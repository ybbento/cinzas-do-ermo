using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Ermo.Production {
    public static class ProductionBuilder {
        const string RequiredVersion="6000.3.30f1";
        [MenuItem("Ermo/Prepare Playable Scene")]
        public static void Prepare(){
            PixelImports.Ensure();
            var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            if(!EditorSceneManager.SaveScene(scene,"Assets/ErmoProduction.unity"))throw new Exception("Não foi possível salvar a cena.");
            EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene("Assets/ErmoProduction.unity",true)};
            PlayerSettings.companyName="Ermo";
            PlayerSettings.productName="Cinzas do Ermo Unity Preview";
            PlayerSettings.bundleVersion="2.1.15";
            PlayerSettings.defaultScreenWidth=1280;PlayerSettings.defaultScreenHeight=720;
            PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
            PlayerSettings.colorSpace=ColorSpace.Gamma;
        }
        [MenuItem("Ermo/Build Windows Preview")]
        public static void Build(){
            if(Application.unityVersion!=RequiredVersion)throw new Exception("Editor exigido: "+RequiredVersion);
            if(!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.Standalone,BuildTarget.StandaloneWindows64))throw new Exception("Instale o módulo Windows Build Support (Mono) pelo Unity Hub.");
            Prepare();
            PlayerSettings.SetScriptingBackend(UnityEditor.Build.NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneWindows64,false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneWindows64,new[]{UnityEngine.Rendering.GraphicsDeviceType.Direct3D11});
            string output=Path.GetFullPath(Path.Combine(Application.dataPath,"../output/Windows/CinzasDoErmo.exe"));
            var args=Environment.GetCommandLineArgs();for(int i=0;i<args.Length-1;i++)if(args[i]=="-ermoOutput")output=Path.GetFullPath(args[i+1]);
            Directory.CreateDirectory(Path.GetDirectoryName(output));
            var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{"Assets/ErmoProduction.unity"},locationPathName=output,target=BuildTarget.StandaloneWindows64,options=BuildOptions.None});
            if(report.summary.result!=BuildResult.Succeeded||!File.Exists(output)||!Directory.Exists(Path.Combine(Path.GetDirectoryName(output),Path.GetFileNameWithoutExtension(output)+"_Data")))throw new Exception("Falha na build: "+report.summary.result);
            Debug.Log("ERMO_BUILD_PASS: "+output+" bytes="+report.summary.totalSize);
        }
    }
}
