using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Ermo.Production {
    public static class ProductionBuilder {
        [MenuItem("Ermo/Prepare Playable Scene")]
        public static void Prepare(){
            var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            EditorSceneManager.SaveScene(scene,"Assets/ErmoProduction.unity");
            EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene("Assets/ErmoProduction.unity",true)};
            PlayerSettings.companyName="Ermo";
            PlayerSettings.productName="Cinzas do Ermo Unity Preview";
            PlayerSettings.defaultScreenWidth=1280;PlayerSettings.defaultScreenHeight=720;
            PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
            PlayerSettings.colorSpace=ColorSpace.Gamma;
        }
        [MenuItem("Ermo/Build Windows Preview")]
        public static void Build(){
            Prepare();
            PlayerSettings.SetScriptingBackend(UnityEditor.Build.NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneWindows64,false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneWindows64,new[]{UnityEngine.Rendering.GraphicsDeviceType.Direct3D11});
            string output=Path.GetFullPath(Path.Combine(Application.dataPath,"../../output/CinzasDoErmoPreview.exe"));
            Directory.CreateDirectory(Path.GetDirectoryName(output));
            var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{"Assets/ErmoProduction.unity"},locationPathName=output,target=BuildTarget.StandaloneWindows64,options=BuildOptions.None});
            if(report.summary.result!=BuildResult.Succeeded)throw new Exception("Falha na build: "+report.summary.result);
        }
    }
}
