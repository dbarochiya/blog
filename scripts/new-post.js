const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
let type = 'article';
const titleParts = [];

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--type' && args[i + 1]) {
    const requested = args[i + 1].toLowerCase();
    if (requested === 'observation' || requested === 'article') {
      type = requested;
    }
    i += 1;
  } else {
    titleParts.push(args[i]);
  }
}

const rawTitle = titleParts.join(' ').trim();
if (!rawTitle) {
  console.error('Usage: npm run new-post -- "Post Title" [--type article|observation]');
  process.exit(1);
}

const slug = rawTitle
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

if (!slug) {
  console.error('Could not derive a valid slug from title:', rawTitle);
  process.exit(1);
}

const postDir = path.join(process.cwd(), 'content', 'posts', slug);
const postFile = path.join(postDir, 'index.md');

if (fs.existsSync(postDir)) {
  console.error(`Directory already exists: ${postDir}`);
  process.exit(1);
}

fs.mkdirSync(postDir, { recursive: true });

const now = new Date().toISOString();
const content = `---
title: "${rawTitle.replace(/"/g, '\\"')}"
subtitle: ""
type: "${type}"
date: "${now}"
tags: []
published: false
---

Write your ${type} here.
`;

fs.writeFileSync(postFile, content, 'utf8');
console.log(`Created ${path.relative(process.cwd(), postFile)} (type: ${type})`);
