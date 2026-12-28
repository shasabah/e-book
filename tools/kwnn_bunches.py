#!/usr/bin/env python3
"""Kawananan daily load, bunches part (Brief_Muat_Harian_Kawananan v1.0, 29 Dec 2026).

Reads the estate's month bunches book (Excel, six phase tabs) and the worker list (Excel, one tab a month)
and writes, into an output folder that must stay OUT of the repository:
  kwnn-data.gs  the office project's own data file (names, codes, the month's bunches, the day totals to check)
  held.json     the lines that are NOT loaded, each with its reason (names inside: never put it on GitHub or in chat)
It prints counts only, no names.

  python3 -I tools/kwnn_bunches.py BUNCHES.xlsx WORKERS.xlsx 2026-12 28 OUTDIR
                                                             month   last day to load (yesterday)
Rules (rule 4 of the brief, no guessing). A line is held when:
  - the name is not on the worker list (exact name; a different spelling is taken only when ONE worker has that
    name, he is a Harvester, and his phase on the list is a phase tab he is in);
  - his code is used by two people on the list, or is not KWNN + 1-2 letters + 6 digits;
  - the BLOCK row under the day is empty or names more than one block.
The book must say the month in its title row ("BUNCHES RECORD ( DECEMBER 2026 )"), or nothing is written.
"""
import sys, re, json, collections, difflib, hashlib, os
import openpyxl

MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis']
CODE = re.compile(r'^KWNN[A-Z]{1,2}\d{6}$')
BLOCK = re.compile(r'^\d{1,2}[AB]?$')


def norm(s):
    s = ' ' + re.sub(r'[^A-Z ]', ' ', str(s).upper()) + ' '
    for w in (' BIN ', ' B ', ' BINTI ', ' BT '):
        s = s.replace(w, ' ')
    return ' '.join(s.split())


def read_workers(path):
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    ws = wb[wb.sheetnames[-1]]          # the latest month is the last tab
    rows = list(ws.iter_rows(values_only=True))
    hr = next(i for i, r in enumerate(rows[:15]) if r and str(r[1]).strip().upper() == 'NAME')
    head = [str(c or '').strip().upper() for c in rows[hr]]
    ix = lambda name: next(i for i, h in enumerate(head) if h.startswith(name))
    cn, cj, cc, cs, cp = ix('NAME'), ix('JOB'), ix('CODE'), ix('SEX'), ix('PHASE')
    out = []
    for r in rows[hr + 1:]:
        if r[cn] and r[cc] and str(r[cc]).strip().upper().startswith('KWNN'):
            out.append(dict(name=' '.join(str(r[cn]).split()), code=str(r[cc]).strip(), job=str(r[cj] or '').strip(),
                            sex=str(r[cs] or '').strip().upper(), phase=re.sub(r'\.0$', '', str(r[cp] or '').strip())))
    return wb.sheetnames[-1], out


def read_bunches(path, month):
    wb = openpyxl.load_workbook(path, data_only=True)
    want = MONTHS[int(month[5:7]) - 1] + ' ' + month[:4]
    lines, titles = [], []
    for ws in wb:
        m = re.search(r'(\d+)', ws.title)
        if not m or 'PHASE' not in ws.title.upper():
            continue
        ph = str(int(m.group(1)))
        title = ' '.join(str(ws.cell(r, c).value or '') for r in range(1, 7) for c in range(1, 6)).upper()
        titles.append(want in ' '.join(title.split()))
        hdr = next((r for r in range(1, 20) if str(ws.cell(r, 1).value).strip().upper() == 'NO' and str(ws.cell(r, 2).value).strip().upper() == 'NAME'), None)
        if not hdr:
            raise SystemExit('no NO/NAME header row in ' + ws.title)
        daycol = {int(float(ws.cell(hdr, c).value)): c for c in range(3, ws.max_column + 1)
                  if isinstance(ws.cell(hdr, c).value, (int, float)) and 1 <= float(ws.cell(hdr, c).value) <= 31}
        r = hdr + 1
        while r <= ws.max_row:
            no, name = ws.cell(r, 1).value, ws.cell(r, 2).value
            if isinstance(no, (int, float)) and isinstance(name, str) and str(ws.cell(r + 1, 2).value).strip().upper() == 'BLOCK':
                nm = ' '.join(name.split()).upper()
                for d, c in daycol.items():
                    v, b = ws.cell(r, c).value, ws.cell(r + 1, c).value
                    if isinstance(v, (int, float)) and v > 0:
                        lines.append(dict(phase=ph, name=nm, day=d, bunches=v, block=re.sub(r'\.0$', '', str(b).strip()) if b is not None else ''))
                r += 3
            else:
                r += 1
    if not titles or not all(titles):
        raise SystemExit('the book does not say "%s" on every phase tab: nothing written' % want)
    return lines


def main():
    bpath, wpath, month, upto, outdir = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5]
    if os.path.abspath(outdir).startswith(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')) + os.sep):
        raise SystemExit('the output folder must be outside the repository (it holds real names)')
    tab, P = read_workers(wpath)
    lines = [l for l in read_bunches(bpath, month) if l['day'] <= upto]
    dup = {c for c, n in collections.Counter(p['code'] for p in P).items() if n > 1}
    byn = collections.defaultdict(list)
    for p in P:
        byn[norm(p['name'])].append(p)
    phases = collections.defaultdict(set)
    for l in lines:
        phases[l['name']].add(l['phase'])
    who, how = {}, {}
    for nm in phases:
        k = norm(nm)
        c = byn.get(k, [])
        if len(c) == 1:
            who[nm], how[nm] = c[0], 'exact'
            continue
        kt = set(k.split())
        cand = [p for p in P if kt <= set(norm(p['name']).split()) or set(norm(p['name']).split()) <= kt]
        if len(cand) != 1:
            cand = [p for x in difflib.get_close_matches(k, list(byn.keys()), n=3, cutoff=0.82) for p in byn[x]]
        if len(cand) == 1 and cand[0]['job'].lower() == 'harvester' and cand[0]['phase'] in phases[nm]:
            who[nm], how[nm] = cand[0], 'spelling'
    held, rows, days, people = [], collections.defaultdict(list), collections.Counter(), {}
    for l in lines:
        p = who.get(l['name'])
        why = ''
        if not p:
            why = 'nama tiada dalam senarai pekerja'
        elif p['code'] in dup:
            why = 'kod pekerja dikongsi dua orang'
        elif not CODE.match(p['code']):
            why = 'kod pekerja tidak betul'
        elif l['bunches'] != int(l['bunches']):
            why = 'tandan bukan nombor bulat'
        elif not BLOCK.match(l['block'].upper()):
            why = 'tiada blok atau dua blok'
        if why:
            held.append(dict(l, why=why, code=p['code'] if p else '', listName=p['name'] if p else ''))
            continue
        people[p['code']] = p
        rows[(p['code'], l['phase'])].append('%d:%d:%s' % (l['day'], int(l['bunches']), l['block'].upper()))
        days['%02d' % l['day']] += int(l['bunches'])
    add = {p['code']: p for p in P if p['job'].lower() == 'harvester' and p['code'] not in dup and CODE.match(p['code'])}
    add.update(people)
    ppl = ['%s|%s|%s|%s' % (p['code'], p['name'].replace('|', ' '), p['job'], p['sex']) for p in sorted(add.values(), key=lambda x: x['code'])]
    ha = [dict(month=month, book='PJSB.KWNN FFB BUNCHES %s %s' % (BULAN[int(month[5:7]) - 1], month[:4]), days=dict(sorted(days.items())),
               rows=['%s|%s|%s' % (c, ph, ','.join(v)) for (c, ph), v in sorted(rows.items())])]
    js = ('// office only: Kawananan names and figures for kwnn-ha.gs. Never on GitHub.\n'
          'var KWNN_PEOPLE_ = ' + json.dumps(ppl, ensure_ascii=True) + ';\nvar KWNN_HA_ = ' + json.dumps(ha, ensure_ascii=True) + ';\n')
    os.makedirs(outdir, exist_ok=True)
    open(os.path.join(outdir, 'kwnn-data.gs'), 'w', encoding='utf-8').write(js)
    json.dump(dict(spelling=[dict(book=n, list=who[n]['name'], code=who[n]['code']) for n in sorted(how) if how[n] == 'spelling'], held=held),
              open(os.path.join(outdir, 'held.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    hw = collections.Counter(h['why'] for h in held)
    print(json.dumps(dict(workerTab=tab, month=month, upTo=upto, people=len(ppl), lines=sum(len(v) for v in rows.values()), bunches=sum(days.values()),
                          lastDay=max(days) if days else '', heldLines=len(held), heldBunches=int(sum(h['bunches'] for h in held)), heldWhy=dict(hw),
                          spellingMatched=sum(1 for n in how if how[n] == 'spelling'), dataBytes=len(js.encode()), dataSha256=hashlib.sha256(js.encode()).hexdigest())))


if __name__ == '__main__':
    main()
