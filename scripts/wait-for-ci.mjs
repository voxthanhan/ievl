import { setTimeout as delay } from 'node:timers/promises';

async function waitForActions() {
  if (process.env.VERCEL_ENV !== 'production') return;

  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (!/^[a-f\d]{40}$/i.test(sha ?? '') || process.env.VERCEL_GIT_COMMIT_REF !== 'main') {
    throw new Error('Production cần một commit được xác định từ nhánh main của GitHub.');
  }

  const url = new URL('https://api.github.com/repos/voxthanhan/ievl/actions/workflows/verify-md14.yml/runs');
  url.search = new URLSearchParams({ branch: 'main', event: 'push', head_sha: sha, per_page: '1' });
  const deadline = Date.now() + 10 * 60 * 1000;
  let previous;
  while (Date.now() < deadline) {
    let run;
    let phase = 'đang chờ GitHub Actions';
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) {
        [run] = (await response.json()).workflow_runs;
        if (run) phase = run.status;
      } else {
        phase = 'GitHub HTTP ' + response.status;
      }
    } catch {
      phase = 'GitHub chưa phản hồi';
    }
    if (run?.head_sha === sha && run.status === 'completed') {
      if (run.conclusion !== 'success') {
        throw new Error('GitHub Actions không đạt cho commit ' + sha.slice(0, 7) + ' (' + run.conclusion + ').');
      }
      console.log('GitHub Actions đã kiểm tra commit ' + sha.slice(0, 7) + ': ' + run.html_url);
      return;
    }
    if (phase !== previous) console.log('Chờ CI cho ' + sha.slice(0, 7) + ': ' + phase);
    previous = phase;
    await delay(12000);
  }

  throw new Error('Hết thời gian chờ GitHub Actions cho commit ' + sha.slice(0, 7) + '.');
}

await waitForActions();
