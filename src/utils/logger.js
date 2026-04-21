export class Logger {
  static info(message) {
    console.log(`ℹ️  ${message}`);
  }

  static success(message) {
    console.log(`✓ ${message}`);
  }

  static error(message) {
    console.error(`✗ ${message}`);
  }

  static warn(message) {
    console.log(`⚠️  ${message}`);
  }

  static debug(message) {
    if (process.env.DEBUG) {
      console.log(`🐛 ${message}`);
    }
  }

  static section(title) {
    console.log(`\n${'─'.repeat(50)}`);
    console.log(`  ${title}`);
    console.log(`${'─'.repeat(50)}\n`);
  }
}
