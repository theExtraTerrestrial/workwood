// What a shell command does, in a few plain words, for one the agent gave no description: "Searched app.js",
// "Edited app.css, then ran the tests". Only what is certain from the command is said: reading is left out beside
// something that changes things, never the other way round, and a command not known here is named by its program.
const FILE = /^[\w@.~+/-]*\.[a-z][a-z0-9]{0,9}$/i;
const nameOf = p => p.replace(/\/+$/, '').split('/').pop();
const QUIET = new Set('cd echo printf export set true false : sleep wait pwd date uptime nproc read local shift unset trap exit return break continue source . [ [[ test pushd popd disown seq mktemp'.split(' '));
const READ = new Set('cat head tail less more nl jq wc ls tree stat file du diff cmp sort uniq cut awk column strings md5sum sha256sum which type readlink realpath basename dirname tr comm xxd od'.split(' '));
const SEARCH = new Set('grep egrep fgrep rg ag find fd'.split(' '));
const TESTS = /^(rspec|jest|vitest|pytest|mocha|ava|phpunit|minitest)$/, SHELLS = /^(bash|sh|zsh)$/, LANGS = /^(node|python3?|ruby|perl|deno|bun|php|tsx|ts-node)$/;

const closing = (s, i) => { let n = 1; for (; i < s.length; i++) { if (s[i] === '(') n++; else if (s[i] === ')' && !--n) break; } return i; };
// The script cut into its commands, each a list of words; what is quoted stays in one word, a heredoc goes with its command.
export function commandsOf(script) {
  const out = [], docs = [], within = t => out.push(...commandsOf(t).map(c => ({ ...c, inner: true }))); let words = [], word = null, quoted = false, piped = false;
  const endWord = () => { if (word != null) words.push({ t: word, q: quoted }); word = null; quoted = false; };
  const end = pipe => { endWord(); if (words.length) out.push({ words, piped, doc: '' }); words = []; piped = pipe; };
  const s = String(script).slice(0, 20000).replace(/\\\n/g, ' ');
  for (let i = 0; i < s.length; i++) {
    const c = s[i], two = s.slice(i, i + 2);
    if (c === '\\') { word = (word ?? '') + (s[++i] ?? ''); continue; }
    if (c === "'") { const e = s.indexOf("'", i + 1); word = (word ?? '') + s.slice(i + 1, e < 0 ? s.length : e); quoted = true; i = e < 0 ? s.length : e; continue; }
    if (c === '"') { let e = i + 1; while (e < s.length && s[e] !== '"') {
        // a message handed over as "$(cat <<'EOF' … )" may hold quotes of its own
        const m = s[e] === '$' && /^\$\(cat <<-?\s*(['"]?)(\w+)\1/.exec(s.slice(e, e + 60)), z = m ? s.indexOf('\n' + m[2], e) : -1;
        if (z > 0) e = z + m[2].length + 1; else { if (s.startsWith('$(', e)) { const to = closing(s, e + 2); within(s.slice(e + 2, to)); } e += s[e] === '\\' ? 2 : 1; }
      }
      word = (word ?? '') + s.slice(i + 1, e); quoted = true; i = e; continue; }
    if (two === '$(' && s[i + 2] !== '(') { const e = closing(s, i + 2) + 1; within(s.slice(i + 2, e - 1)); word = (word ?? '') + s.slice(i, e); quoted = true; i = e - 1; continue; }
    if (c === '#' && word == null) { while (i < s.length && s[i] !== '\n') i++; i--; continue; }
    if (two === '<<' && s[i + 2] !== '<') {
      const m = /^<<-?\s*(['"]?)([\w-]+)\1/.exec(s.slice(i, i + 80));
      if (m) { endWord(); docs.push(m[2]); i += m[0].length - 1; continue; }
    }
    if (c === '\n') {
      end(false);
      while (docs.length) { const tag = docs.shift(), rest = s.slice(i + 1), m = new RegExp(`^[ \\t]*${tag}[ \\t]*$`, 'm').exec(rest), body = m ? rest.slice(0, m.index) : rest;
        const own = out.findLast(x => !x.doc); if (own) own.doc = body; i += m ? m.index + m[0].length : rest.length; }
      continue;
    }
    if (c === '>' || c === '<') {
      if (word != null && /^\d$/.test(word) && !quoted) word = null;      // 2>
      if (word === '&') word = null;
      endWord(); let op = c; if (s[i + 1] === '>') { op = '>>'; i++; }
      if (s[i + 1] === '&') { i++; while (/[\d-]/.test(s[i + 1] || '')) i++; continue; }
      words.push({ t: op, op: true }); continue;
    }
    if (two === '&&' || two === '||') { end(false); i++; continue; }
    if (two === '&>') continue;
    if (c === '|') { end(true); continue; }
    if (c === ';' || c === '&' || (c === '(' || c === ')') && word == null) { end(false); continue; }
    if (/\s/.test(c)) { endWord(); continue; }
    word = (word ?? '') + c;
  }
  end(false); return out;
}

const list = files => { const n = [...new Set(files.map(nameOf).filter(Boolean))]; return n.length < 3 ? n.join(' and ') : `${n[0]} and ${n.length - 1} more`; };
const act = (rank, v, p, what = '', files = []) => ({ rank, v, p, what, files });
const scratch = f => /^(\/tmp\/|\/dev\/|\$|&)/.test(f);

// What a search looks for, when that is a word or two rather than a pattern only a program reads.
const termsOf = p => { const all = String(p).split(/\\?\|/).map(t => t.replace(/^\(|\)$|\\b|^\^|\$$/g, '').replace(/\\([.()[\]{}])/g, '$1').trim()).filter(t => /^[\w][\w .:/-]{2,28}$/.test(t));
  return all.length ? all.slice(0, 2).map(t => `“${t}”`).join(', ') + (all.length > 2 ? '…' : '') : ''; };

function actsOf({ words, piped, doc }) {
  // where the output goes, then the words themselves
  const to = [], w = []; for (let i = 0; i < words.length; i++) { if (!words[i].op) w.push(words[i]); else { if (words[i].t !== '<' && words[i + 1]) to.push(words[i + 1].t); i++; } }
  while (w.length) {
    const t = w[0].t;
    if (/^(for|case|select|function)$/.test(t)) return [];
    if (/^(do|then|else|elif|if|while|until|!|\{|\}|done|fi|esac|time|nohup|exec|command|sudo|env|xargs|setsid)$/.test(t) || /^\w+=/.test(t) && !/^\w+=.*\(/.test(t) || /^\w+=/.test(t)) { w.shift(); if (t === 'xargs' || t === 'env' || t === 'sudo') while (w[0]?.t.startsWith('-')) { const f = w.shift().t; if (/^-[nPILu]$/.test(f)) w.shift(); } continue; }
    if (t === 'timeout' || t === 'nice') { w.shift(); while (/^-|^\d+[smh]?$/.test(w[0]?.t || '')) w.shift(); continue; }
    if (t === 'npx' || t === 'bundle' && w[1]?.t === 'exec') { w.splice(0, t === 'npx' ? 1 : 2); while (w[0]?.t.startsWith('-')) w.shift(); continue; }
    break;
  }
  const saved = to.filter(f => !scratch(f)), wrote = saved.length ? [act(6, 'Writing', 'Wrote', list(saved), saved)] : doc && to.length ? [act(2, 'Writing', 'Wrote', 'a temporary file')] : [];
  if (!w.length) return wrote;
  const prog = nameOf(w[0].t), args = w.slice(1).map(x => x.t), rest = args.filter(a => !a.startsWith('-')), sub = rest[0] || '', files = w.slice(1).filter(x => FILE.test(x.t) && !x.t.startsWith('-')).map(x => x.t);
  const has = re => args.some(a => re.test(a)), one = (...a) => [act(...a), ...wrote];
  if (QUIET.has(prog) || /^-[vV]$/.test(prog)) return wrote;
  if (prog === 'tee') { const f = rest.filter(x => !scratch(x)); return f.length ? one(6, 'Writing', 'Wrote', list(f), f) : wrote; }
  if (prog === 'sed' || prog === 'perl' && has(/^-\w*i/)) {
    if (has(/^(-[a-zA-Z]*i|--in-place)/)) { const f = files.length ? files : []; return one(6, 'Editing', 'Edited', list(f) || 'files', f); }
    return piped ? wrote : one(1, 'Reading', 'Read', list(files) || 'files', files);
  }
  if (prog === 'find' && has(/^-(delete|exec|execdir|ok)$/)) return has(/^-delete$/) || rest.includes('rm') ? one(8, 'Deleting', 'Deleted', 'files it finds') : one(3, 'Running', 'Ran', 'a command on the files it finds');
  if (SEARCH.has(prog)) { if (piped) return wrote; const f = w.slice(1).filter((x, i) => !x.q && FILE.test(x.t) && w[i]?.t !== '-e').map(x => x.t); const pat = args[args.findIndex(a => /^(-\w*e|--regexp)$/.test(a)) + 1 || args.findIndex(a => !a.startsWith('-'))];
    return [{ ...act(1, 'Searching', 'Searched', list(f) || 'the files', f), terms: /^(find|fd)$/.test(prog) ? '' : termsOf(pat || '') }, ...wrote]; }
  if (READ.has(prog)) return piped || wrote.length ? wrote : one(1, 'Reading', 'Read', list(files) || (prog === 'ls' || prog === 'tree' ? 'a folder' : 'files'), files);
  if (prog === 'git') {
    let a = args; while (a[0]?.startsWith('-')) a = a.slice(/^-[cC]$/.test(a[0]) ? 2 : 1);
    const g = a[0] || '', wt = a[1] || '';
    const G = { push: [9, 'Pushing', 'Pushed', 'to the remote'], commit: [7, 'Committing', 'Committed', 'the changes'], merge: [7, 'Merging', 'Merged', 'a branch'], rebase: [7, 'Rebasing', 'Rebased', 'the branch'], reset: [7, 'Resetting', 'Reset', 'git'], 'cherry-pick': [7, 'Picking', 'Picked', 'a commit'], revert: [7, 'Reverting', 'Reverted', 'a commit'],
      pull: [5, 'Pulling', 'Pulled', 'from the remote'], fetch: [2, 'Fetching', 'Fetched', 'from the remote'], clone: [5, 'Cloning', 'Cloned', 'a repository'], add: [2, 'Staging', 'Staged', 'the changes'], rm: [8, 'Deleting', 'Deleted', list(files) || 'files'], clean: [8, 'Deleting', 'Deleted', 'untracked files'],
      checkout: [5, 'Checking out', 'Checked out', list(files) || 'a branch'], switch: [5, 'Switching', 'Switched', 'branch'], restore: [7, 'Restoring', 'Restored', list(files) || 'files'],
      diff: [1, 'Looking at', 'Looked at', 'the changes'], status: [1, 'Looking at', 'Looked at', 'the changes'], log: [1, 'Looking at', 'Looked at', 'the git history'], show: [1, 'Looking at', 'Looked at', 'the git history'], blame: [1, 'Looking at', 'Looked at', 'the git history'], grep: [1, 'Searching', 'Searched', 'the files'], 'ls-files': [1, 'Reading', 'Read', 'the list of files'], 'rev-parse': null, 'ls-tree': null, 'check-ignore': null, 'merge-base': null, 'merge-tree': null, 'for-each-ref': null, 'rev-list': null, 'ls-remote': null, 'cat-file': null, remote: null };
    if (g === 'worktree') return wt === 'add' ? one(5, 'Making', 'Made', 'a worktree') : wt === 'remove' ? one(8, 'Removing', 'Removed', 'a worktree') : one(1, 'Looking at', 'Looked at', 'the worktrees');
    if (g === 'branch' || g === 'tag') return has(/^(-[dD]|--delete)$/) ? one(8, 'Deleting', 'Deleted', `a ${g}`) : one(...(g === 'tag' && has(/^-[am]/) ? [5, 'Making', 'Made', 'a tag'] : [1, 'Looking at', 'Looked at', g === 'tag' ? 'the tags' : 'the branches']));
    if (Object.hasOwn(G, g)) return G[g] ? one(...G[g]) : wrote;
    return one(3, 'Running', 'Ran', `git ${g}`.trim());
  }
  if (prog === 'gh') {
    const what = { pr: 'a pull request', issue: 'an issue', release: 'a release', run: 'the CI runs', workflow: 'the CI runs', repo: 'the repository' }[sub], v = rest[1] || '';
    const V = { create: [9, 'Opening', 'Opened'], merge: [9, 'Merging', 'Merged'], close: [9, 'Closing', 'Closed'], comment: [9, 'Commenting on', 'Commented on'], edit: [9, 'Editing', 'Edited'], review: [9, 'Reviewing', 'Reviewed'], delete: [9, 'Deleting', 'Deleted'], rerun: [7, 'Rerunning', 'Reran'],
      view: [3, 'Checking', 'Checked'], checks: [3, 'Checking', 'Checked'], list: [3, 'Checking', 'Checked'], status: [3, 'Checking', 'Checked'], watch: [3, 'Checking', 'Checked'], diff: [3, 'Checking', 'Checked'] };
    return what && Object.hasOwn(V, v) ? one(...V[v], what) : one(3, sub === 'api' ? 'Calling' : 'Running', sub === 'api' ? 'Called' : 'Ran', sub === 'api' ? 'GitHub' : `gh ${sub}`.trim());
  }
  if (prog === 'rm' || prog === 'rmdir' || prog === 'unlink') { const f = rest.filter(x => !x.startsWith('/tmp/')), named = f.filter(x => !/[$*]/.test(x)); return one(f.length ? 8 : 2, 'Deleting', 'Deleted', !f.length ? 'temporary files' : named.length === f.length ? list(f) : 'files', named.length === f.length ? f : []); }
  if (prog === 'mv') return one(5, 'Moving', 'Moved', nameOf(sub));
  if (prog === 'cp' || prog === 'rsync') return one(rest.every(scratch) || scratch(rest.at(-1) || '') ? 2 : 5, 'Copying', 'Copied', nameOf(sub));
  if (prog === 'mkdir' || prog === 'touch' || prog === 'chmod' || prog === 'ln') return wrote;
  if (prog === 'curl' || prog === 'wget') { const u = args.map(a => /^https?:\/\/([^/\s$]+)/.exec(a)?.[1]).find(Boolean); const sends = has(/^(-X|--request|-d|--data.*|-F|--form.*|-T|--json)/); return one(3, sends ? 'Calling' : 'Fetching', sends ? 'Called' : 'Fetched', u || 'a page'); }
  if (/^(kill|pkill|killall)$/.test(prog)) return one(5, 'Stopping', 'Stopped', 'a program');
  if (/^(ps|pgrep|lsof|ss|top|free|df)$/.test(prog)) return one(1, 'Looking at', 'Looked at', 'what is running');
  if (/^(npm|pnpm|yarn|bun)$/.test(prog)) {
    const s = sub === 'run' ? rest[1] || '' : sub;
    if (/^(t|test)(:|$)/.test(s)) return one(5, 'Running', 'Ran', 'the tests');
    if (/^(install|i|ci|add)$/.test(s)) return one(6, 'Installing', 'Installed', 'packages');
    if (/^(uninstall|remove)$/.test(s)) return one(6, 'Removing', 'Removed', 'packages');
    return one(4, 'Running', 'Ran', `${prog} ${sub}${sub === 'run' ? ' ' + s : ''}`.trim());
  }
  if (TESTS.test(prog) || LANGS.test(prog) && has(/^--test$/) || /^(cargo|go|rails|rake|dotnet)$/.test(prog) && sub === 'test') return files.length ? one(5, 'Running the tests in', 'Ran the tests in', list(files), files) : one(5, 'Running', 'Ran', 'the tests');
  if (LANGS.test(prog) || SHELLS.test(prog)) {
    if (has(/^(--check|-c)$/) && FILE.test(sub)) return one(3, 'Checking', 'Checked', list(files), files);
    const code = doc || (has(/^-\w*[ce]$/) ? w.find((x, i) => i && x.q)?.t || '' : '');
    if (!code && FILE.test(sub)) return one(4, 'Running', 'Ran', nameOf(sub));
    // a script that saves files is an edit, of the files it names itself
    if (/\.write\(|writeFile|write_text|File\.write|open\([^)]*,\s*['"][wa]/.test(code)) {
      const f = [...code.matchAll(/(?:^|[\s(,=;])(?:Path\(|open\(|p\s*=\s*|f\s*=\s*|sub\(|edit\(|readFileSync\(|writeFileSync\()?(['"])([\w@.~+/-]*\/?[\w@.+-]+\.(?:m?[jt]sx?|cjs|css|scss|html?|slim|erb|rb|py|md|json|ya?ml|sh|ps1|svg|txt|toml|go|rs|java|php|vue|cmd))\1/g)].map(m => m[2]).filter(x => !scratch(x));
      return one(6, 'Editing', 'Edited', list(f) || 'files', f);
    }
    return one(4, 'Running', 'Ran', 'a small script');
  }
  if (!/^[\w.+-]+$/.test(prog)) return one(3, 'Running', 'Ran', 'a script');
  return one(3, 'Running', 'Ran', /^[a-z][\w-]*$/i.test(sub) && !FILE.test(prog) ? `${prog} ${sub}` : prog);
}

/** { v, w, p, q }: the verb and the rest while it runs ("Editing", "app.css, then running the tests"), and once it is done. */
export function gistOf(script) {
  let all; try { all = commandsOf(script).flatMap(c => actsOf(c).filter(a => !c.inner || a.rank > 2)); } catch { return null; }
  if (!all.length) return null;
  const top = Math.max(...all.map(a => a.rank)); if (top > 2) all = all.filter(a => a.rank > 2);
  // the same thing done several times is said once, with all its files
  const by = new Map();
  for (const a of all) { const k = a.v + (a.files.length ? '' : ' ' + a.what), o = by.get(k); if (o) { o.files.push(...a.files); o.rank = Math.max(o.rank, a.rank); o.terms ||= a.terms; } else by.set(k, { ...a, files: [...a.files] }); }
  let acts = [...by.values()].map(a => a.files.length ? { ...a, what: list(a.files) } : a);
  if (acts.some(a => a.what)) acts = acts.filter(a => a.what); else return null;
  if (top <= 1 && acts.some(a => a.files.length)) acts = acts.filter(a => a.files.length);
  const keep = [...acts].sort((a, b) => b.rank - a.rank).slice(0, 2), said = acts.filter(a => keep.includes(a)), more = acts.length > 2 && top > 2;
  const sought = a => a.terms ? ` for ${a.terms}` : '';
  const low = s => s[0].toLowerCase() + s.slice(1), line = k => said.map((a, i) => i ? `${more ? ', ' : ', then '}${low(a[k])} ${a.what}${sought(a)}` : a.what + sought(a)).join('') + (more ? ' and more' : '');
  return { v: said[0].v, w: line('v'), p: said[0].p, q: line('p') };
}
