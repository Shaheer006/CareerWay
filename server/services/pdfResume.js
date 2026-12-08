import PDFDocument from 'pdfkit';
import { canonicalSkill, parseSkillList, safeJsonParse } from './matcher.js';

export function buildResumePdfBuffer({ user, profile, job, verified, config, template }) {
  return new Promise((resolve, reject) => {
    const isCompact = (template || config?.template) === 'Compact Student (ATS)';
    const margin = isCompact ? 38 : 46;
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: margin, bottom: margin, left: margin, right: margin },
      autoFirstPage: true,
    });

    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const sections = {
      summary: true,
      skills: true,
      projects: true,
      experience: true,
      education: true,
      ...(config?.sections || {}),
    };
    const disabledProofs = new Set(config?.disabledProofUrls || []);
    const contentWidth = doc.page.width - margin * 2;
    const maxBodyY = doc.page.height - margin - 26;

    const hasRoom = (needed = 40) => doc.y + needed < maxBodyY;

    // Header
    doc
      .font('Helvetica-Bold')
      .fontSize(isCompact ? 19 : 21)
      .fillColor('#18181B')
      .text(user.name, { align: isCompact ? 'center' : 'left' });

    const contactParts = [
      [profile.city, profile.country].filter(Boolean).join(', '),
      user.email,
      profile.github ? profile.github.replace(/^https?:\/\//, '') : '',
    ].filter(Boolean);

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#52525B')
      .text(contactParts.join(' · '), { align: isCompact ? 'center' : 'left' });

    doc.moveDown(0.5);
    doc
      .moveTo(margin, doc.y)
      .lineTo(doc.page.width - margin, doc.y)
      .strokeColor('#E4E4E7')
      .lineWidth(1)
      .stroke();
    doc.moveDown(0.6);

    const sectionTitle = (title) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#18181B')
        .text(title, { characterSpacing: 0.7 });
      doc.moveDown(0.25);
    };

    // Summary
    if (sections.summary && hasRoom(48)) {
      sectionTitle('SUMMARY');
      const summaryText =
        (config?.tailoredSummary && String(config.tailoredSummary).trim()) ||
        profile.about ||
        profile.headline ||
        `Early-career software engineer targeting ${job.title} at ${job.company}.`;
      doc.font('Helvetica').fontSize(isCompact ? 9 : 9.5).fillColor('#27272A').text(summaryText, {
        width: contentWidth,
        lineGap: 1.5,
      });
      doc.moveDown(0.65);
    }

    // Skills (matched skills first)
    if (sections.skills && hasRoom(48)) {
      sectionTitle('SKILLS');
      const allSkills = parseSkillList(profile.skills);
      const verifiedCanon = new Set((verified?.badges || []).map(canonicalSkill));
      const jobCanon = new Set(parseSkillList(job?.skills || '').map(canonicalSkill));

      const matchedSkills = allSkills.filter((s) => jobCanon.has(canonicalSkill(s)));
      const otherSkills = allSkills.filter((s) => !jobCanon.has(canonicalSkill(s)));

      const formatSkill = (s) => (verifiedCanon.has(canonicalSkill(s)) ? `${s} (GitHub Verified)` : s);

      if (matchedSkills.length > 0) {
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor('#0F766E')
          .text(`Role-Aligned: ${matchedSkills.map(formatSkill).join(' · ')}`, { width: contentWidth });
        doc.moveDown(0.2);
      }
      if (otherSkills.length > 0) {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#27272A')
          .text(`Additional: ${otherSkills.map(formatSkill).join(' · ')}`, { width: contentWidth });
      }
      doc.moveDown(0.65);
    }

    // Verified proof links
    const activeProofs = (verified?.proof || []).filter(
      (p) => p.github_url && !disabledProofs.has(p.github_url)
    );
    if (activeProofs.length > 0 && config?.includeProof !== false && hasRoom(48)) {
      sectionTitle('VERIFIED PROOF OF WORK');
      for (const proof of activeProofs.slice(0, 3)) {
        if (!hasRoom(30)) break;
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor('#18181B')
          .text(`${proof.title} (${proof.technology || proof.skills})`, { width: contentWidth });
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor('#0F766E')
          .text(proof.github_url, { link: proof.github_url, width: contentWidth });
        doc.moveDown(0.25);
      }
      doc.moveDown(0.4);
    }

    // Projects
    if (sections.projects && hasRoom(48)) {
      const projects = safeJsonParse(profile.projects_json, []);
      if (projects.length > 0) {
        sectionTitle('PROJECTS');
        for (const proj of projects.slice(0, 3)) {
          if (!hasRoom(36)) break;
          doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#18181B').text(proj.name || 'Project', { width: contentWidth });
          if (proj.url) {
            doc
              .font('Helvetica')
              .fontSize(8.5)
              .fillColor('#0F766E')
              .text(proj.url.replace(/^https?:\/\//, ''), { link: proj.url, width: contentWidth });
          }
          for (const bullet of (proj.bullets || []).slice(0, 2)) {
            if (!bullet || !hasRoom(16)) break;
            doc.font('Helvetica').fontSize(9).fillColor('#27272A').text(`• ${bullet}`, {
              indent: 8,
              width: contentWidth - 8,
            });
          }
          doc.moveDown(0.35);
        }
        doc.moveDown(0.25);
      }
    }

    // Experience
    if (sections.experience && hasRoom(44)) {
      const experience = safeJsonParse(profile.experience_json, []);
      if (experience.length > 0) {
        sectionTitle('EXPERIENCE');
        for (const exp of experience.slice(0, 3)) {
          if (!hasRoom(30)) break;
          const periodSuffix = exp.period ? `  (${exp.period})` : '';
          doc
            .font('Helvetica-Bold')
            .fontSize(9.5)
            .fillColor('#18181B')
            .text(`${exp.role || 'Role'} · ${exp.company || ''}${periodSuffix}`, { width: contentWidth });
          if (exp.summary && hasRoom(18)) {
            doc.font('Helvetica').fontSize(9).fillColor('#27272A').text(`• ${exp.summary}`, {
              indent: 8,
              width: contentWidth - 8,
            });
          }
          doc.moveDown(0.3);
        }
        doc.moveDown(0.25);
      }
    }

    // Education
    if (sections.education && profile.education && hasRoom(32)) {
      sectionTitle('EDUCATION');
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#18181B').text(profile.education, { width: contentWidth });
    }

    // Footer at bottom of page 1
    doc
      .font('Helvetica-Oblique')
      .fontSize(8)
      .fillColor('#71717A')
      .text(
        `Tailored for ${job.title} at ${job.company} · Generated via CareerWay`,
        margin,
        doc.page.height - 28,
        { lineBreak: false }
      );

    doc.end();
  });
}
