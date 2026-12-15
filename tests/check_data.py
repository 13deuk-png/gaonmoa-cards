"""data/*.json 산술·형식 검사. 실행: python tests/check_data.py  (실패 시 exit 1)"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

def parse_won(text):
    """'3,000만 원' -> 30000000, '600만 원' -> 6000000, '1억 2,000만 원' 지원"""
    t = text.replace(",", "").replace("원", "").replace(" ", "")
    total = 0
    m = re.search(r"(\d+)억", t)
    if m: total += int(m.group(1)) * 100_000_000
    m = re.search(r"(\d+)만", t)
    if m: total += int(m.group(1)) * 10_000
    m = re.search(r"(\d+)$", t)
    if m and not t.endswith(("만", "억")): total += int(m.group(1))
    return total

def check(path):
    d = json.loads(path.read_text(encoding="utf-8"))
    errs = []
    for k in ("title", "rows", "cta", "source", "bubble"):
        if k not in d: errs.append(f"필수 키 없음: {k}")
    calc = d.get("calc")
    cores = [r for r in d.get("rows", []) if r.get("core")]
    if len(cores) != 1: errs.append(f"core 행은 정확히 1개여야 함 (현재 {len(cores)})")
    for r in d.get("rows", []):
        got = parse_won(r["value"])
        if calc:
            want = calc["daily_wage"] * calc["days_per_month"] * r["years"]
            if got != want:
                errs.append(f"{r['years']}년: 값 {r['value']}={got:,} ≠ 평균임금x30x연수={want:,}")
        m = re.fullmatch(r"([\d,]+)만×(\d+)", r["formula"])
        if m:
            f = int(m.group(1).replace(",", "")) * 10_000 * int(m.group(2))
            if f != got: errs.append(f"{r['years']}년: 식 {r['formula']}={f:,} ≠ 값 {got:,}")
            if int(m.group(2)) != r["years"]: errs.append(f"{r['years']}년: 식의 곱수 불일치")
    if cores:
        c = cores[0]
        if c["value"].replace(" ", "") not in d["bubble"].replace(" ", "").replace("\n", "").replace("*", ""):
            errs.append("말풍선에 core 값이 없음")
    return errs

def main():
    files = sorted((ROOT / "data").glob("*.json"))
    if not files: print("data/*.json 없음"); return 1
    bad = 0
    for f in files:
        e = check(f)
        print(("OK   " if not e else "FAIL ") + f.name)
        for x in e: print("   -", x)
        bad += bool(e)
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
