const dev = process.argv.includes('dev');
if (dev && !process.env.IEVL_VELITE_STARTED) {
  process.env.IEVL_VELITE_STARTED = '1';
  const { build: buildLessons } = await import('velite');
  await buildLessons({ watch: true });
}

/** @type {import('next').NextConfig} */
const config = { devIndicators: false };

export default config;
