import json,sys,requests,os
from concurrent.futures import ThreadPoolExecutor
KREA="https://mcp-tools-flux-1-krea-dev.hf.space/gradio_api"
KON="https://mcp-tools-flux-1-kontext-dev.hf.space/gradio_api"
def run(base,data,out):
    r=requests.post(f"{base}/call/infer",json={"data":data},timeout=120).json()
    eid=r["event_id"]; last=None
    with requests.get(f"{base}/call/infer/{eid}",stream=True,timeout=600) as s:
        ev=None
        for line in s.iter_lines(decode_unicode=True):
            if line.startswith("event:"): ev=line[6:].strip()
            if line.startswith("data:"):
                if ev=="error": raise Exception(line)
                last=line[5:].strip()
                if ev=="complete": break
    d=json.loads(last); x=d[0]; url=x["url"] if isinstance(x,dict) else x
    open(out,"wb").write(requests.get(url,timeout=120).content); return out
def upload(base,path):
    r=requests.post(f"{base}/upload",files={"files":open(path,"rb")},timeout=120).json()
    return {"path":r[0],"url":f"{base}/file={r[0]}","orig_name":os.path.basename(path),"meta":{"_type":"gradio.FileData"}}
def krea(out,prompt,seed): return run(KREA,[prompt,seed,False,768,1344,4.5,28],out)
def kontext(out,src,prompt,seed): return run(KON,[upload(KON,src),prompt,seed,False,2.5,28],out)
jobs=json.load(open(sys.argv[1]))
def do(j):
    for t in range(3):
        try:
            f=krea if j["t"]=="krea" else kontext
            args=[j["out"],j["p"],j.get("seed",11)] if j["t"]=="krea" else [j["out"],j["src"],j["p"],j.get("seed",11)]
            f(*args); return "ok "+j["out"]
        except Exception as e: err=str(e)[:200]
    return "FAIL "+j["out"]+" "+err
with ThreadPoolExecutor(1) as ex:
    for r in ex.map(do,jobs): print(r,flush=True)
