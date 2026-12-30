extends RefCounted
## Local frame diagnostics, no networking, storage or simulation changes.
const WINDOW=180
var samples: Array[float]=[]
var next=0

func reset():
	samples.clear()
	next=0

func record(seconds:float):
	if not is_finite(seconds) or seconds<=0:return
	var ms=seconds*1000.0
	if samples.size()<WINDOW:samples.append(ms)
	else:
		samples[next]=ms
		next=(next+1)%WINDOW

func snapshot() -> Dictionary:
	if samples.is_empty():return {"frames":0,"mean":0.0,"p95":0.0,"max":0.0}
	var sorted=samples.duplicate()
	sorted.sort()
	var sum=0.0
	for value in sorted:sum+=value
	return {"frames":sorted.size(),"mean":sum/sorted.size(),"p95":sorted[ceili(sorted.size()*0.95)-1],"max":sorted.back()}
