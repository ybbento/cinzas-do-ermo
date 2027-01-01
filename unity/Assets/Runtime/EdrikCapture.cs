using System;
using System.Collections;
using System.Globalization;
using System.IO;
using UnityEngine;

namespace Ermo.Production {
    public sealed partial class ErmoGame {
        private bool reviewing;
        private IEnumerator ReviewAll(){
            var sequence=ReviewSequence();
            while(true){
                bool more=false;
                try{more=sequence.MoveNext();}
                catch(Exception ex){Debug.LogException(ex);Application.Quit(2);}
                if(!more)yield break;
                yield return sequence.Current;
            }
        }
        private IEnumerator ReviewSequence(){
            // Only runs in a player started using -ermoRevisao. Never touch the permanent profile.
            string folder=Path.Combine(Path.GetDirectoryName(Application.dataPath),"Revisoes",
                DateTime.Now.ToString("yyyyMMdd-HHmmss",CultureInfo.InvariantCulture)+"-"+Guid.NewGuid().ToString("N").Substring(0,6));
            Directory.CreateDirectory(folder);
            string csv=Path.Combine(folder,"medidas.csv");
            File.WriteAllText(csv,"bioma,inimigos,fx,arma,quadros,mediana_ms,p95_ms,pico_alocado_unity_bytes,pose,imagem\n");
            var end=new WaitForEndOfFrame();
            var samples=new float[Run.ReviewSamples];
            foreach(string id in RegionIds)foreach(int count in new[]{Run.Cap,Run.ReviewCap})foreach(bool full in new[]{true,false}){
                detailed=full;
                selectedRegion=id;
                run=Run.ReviewHorde(data.ForRegion(id),count);
                SetPage(ScreenPage.Run);
                long peak=0;
                string key=id+"-"+count+"-"+(full?"completo":"reduzido");
                for(int i=0;i<Run.ReviewWarmup+samples.Length;i++){
                    run.StepReview();Visuals();
                    if(run.State!=RunState.Running||run.Enemies.Count!=count||heroBody.sprite!=heroFrames[EdrikMotion.Frame(run)]||
                        heroBody.transform.position!=heroShadow.transform.position||heroBody.transform.localScale!=Vector3.one)
                        throw new InvalidOperationException("Falha na revisão de Edrik em "+key+" no quadro "+i);
                    yield return end;
                    if(i>=Run.ReviewWarmup){
                        samples[i-Run.ReviewWarmup]=Time.unscaledDeltaTime*1000f;
                        peak=Math.Max(peak,UnityEngine.Profiling.Profiler.GetTotalAllocatedMemoryLong());
                    }
                    // Start next step in Update, not a second time at the end of the same frame.
                    if(i<Run.ReviewWarmup+samples.Length-1)yield return null;
                }
                Array.Sort(samples);
                float median=(samples[samples.Length/2-1]+samples[samples.Length/2])*.5f;
                float p95=samples[(int)Math.Ceiling(.95*samples.Length)-1];
                var image=ScreenCapture.CaptureScreenshotAsTexture();
                if(image==null)throw new InvalidOperationException("Captura indisponível em "+key);
                try{File.WriteAllBytes(Path.Combine(folder,key+".png"),image.EncodeToPNG());}
                finally{Destroy(image);}
                File.AppendAllText(csv,string.Format(CultureInfo.InvariantCulture,"{0},{1},{2},{3},{4},{5:F3},{6:F3},{7},{8},{9}.png\n",
                    id,count,full?"completo":"reduzido",run.WeaponId,samples.Length,median,p95,peak,EdrikMotion.Frame(run),key));
                yield return null;
            }
            Debug.Log("ERMO_REVIEW_PASS: "+folder);
            Application.Quit(0);
        }
    }
}
