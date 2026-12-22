// Use installed Chrome by default. CHROME_PATH can point to another Chromium browser.
module.exports = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: 'chrome' }
