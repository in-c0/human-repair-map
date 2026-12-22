"""Shared loaders for the benchmark relevance check. Reads only; runs nothing from the datasets."""
import json, re, ast
import pyarrow.parquet as pq

LAB = ['LitQA2', 'SuppQA', 'DbQA', 'ProtocolQA', 'SeqQA', 'CloningScenarios', 'FigQA', 'TableQA']
DOI_RE = re.compile(r'10\.\d{4,9}/[^\s"\'\],]+', re.I)

def norm_doi(s):
    return s.lower().rstrip('.').strip()

def dois_in(v):
    if v is None: return []
    return sorted({norm_doi(d) for d in DOI_RE.findall(json.dumps(v) if not isinstance(v, str) else v)})

def load_lab(d, name):
    pf = pq.ParquetFile(f'{d}/lab-bench/{name}.parquet')
    cols = [c for c in pf.schema_arrow.names if c not in ('figure', 'tables')]  # skip image bytes
    return pf.read(columns=cols).to_pylist(), pf.schema_arrow.names

def load_bix(d):
    return [json.loads(l) for l in open(f'{d}/BixBench/BixBench.jsonl', encoding='utf-8') if l.strip()]

def item_sources(r):
    return dois_in([r.get('source'), r.get('sources'), r.get('paper')])
