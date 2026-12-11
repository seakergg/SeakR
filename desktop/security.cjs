'use strict';

const path = require('node:path');
const { fileURLToPath } = require('node:url');

function isTrustedAppSender(event, siteRoot) {
  const frame = event?.senderFrame;
  if (!frame || !event?.sender || frame !== event.sender.mainFrame) return false;

  let targetPath;
  try {
    const url = new URL(frame.url);
    if (url.protocol !== 'file:' || url.username || url.password) return false;
    targetPath = path.resolve(fileURLToPath(url));
  } catch {
    return false;
  }

  const rootPath = path.resolve(siteRoot);
  const relativePath = path.relative(rootPath, targetPath);
  return relativePath === '' ||
    (relativePath !== '..' &&
      !relativePath.startsWith('..' + path.sep) &&
      !path.isAbsolute(relativePath));
}

module.exports = { isTrustedAppSender };
