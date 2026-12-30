using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace ErmoBench {
    public static class EditorBuilder{
        private const string ExpectedVersion="6000.7.1f1";
        private static void EnsureExpectedVersion(){
            if(Application.unityVersion!=ExpectedVersion)
                throw new InvalidOperationException($"Engine lab uses Unity {ExpectedVersion}; opened with {Application.unityVersion}. Use the pinned editor.");
        }
        [MenuItem("Ermo Lab/Prepare Playable Scene")]
        public static void PrepareScene(){
            EnsureExpectedVersion();
            var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            EditorSceneManager.SaveScene(scene,"Assets/BenchmarkScene.unity");
            EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene("Assets/BenchmarkScene.unity",true)};
        }
        [MenuItem("Ermo Lab/Build Windows Benchmark")]
        public static void BuildWindows(){
            // No player data, external packages, login software or game saves are touched.
            EnsureExpectedVersion();
            if(!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.Standalone,BuildTarget.StandaloneWindows64))
                throw new InvalidOperationException("Windows x64 build support missing. Add the Windows module in Unity Hub.");
            PrepareScene();
            PlayerSettings.companyName="ErmoLab";
            PlayerSettings.productName="ErmoEngineLabUnity";
            PlayerSettings.defaultScreenWidth=1280;PlayerSettings.defaultScreenHeight=720;
            PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
            PlayerSettings.runInBackground=true;
            PlayerSettings.colorSpace=ColorSpace.Gamma;
            QualitySettings.vSyncCount=0;
            PlayerSettings.SetScriptingBackend(UnityEditor.Build.NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
            // Avoid Unity 6000.7.1f1 known .NET Framework-profile duplicate assembly issue.
            PlayerSettings.SetApiCompatibilityLevel(UnityEditor.Build.NamedBuildTarget.Standalone,ApiCompatibilityLevel.NET_Standard);
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneWindows64,false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneWindows64,new[]{UnityEngine.Rendering.GraphicsDeviceType.Direct3D11});
            string output=Path.GetFullPath(Path.Combine(Application.dataPath,"../../output/ErmoBench_Unity.exe"));
            foreach(string arg in Environment.GetCommandLineArgs())if(arg.StartsWith("--build-out=",StringComparison.Ordinal))output=Path.GetFullPath(arg.Substring("--build-out=".Length));
            Directory.CreateDirectory(Path.GetDirectoryName(output));
            var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
                scenes=new[]{"Assets/BenchmarkScene.unity"},locationPathName=output,
                target=BuildTarget.StandaloneWindows64,options=BuildOptions.None
            });
            if(report.summary.result!=BuildResult.Succeeded)throw new Exception("Unity build failed: "+report.summary.result);
            Debug.Log("UNITY BUILD PASS version="+Application.unityVersion+" "+output);
        }
    }
    public sealed class LabTextureImporter:AssetPostprocessor{
        private void OnPreprocessTexture(){
            if(!assetPath.Contains("/Resources/BenchArt/"))return;
            var t=(TextureImporter)assetImporter;
            t.textureType=TextureImporterType.Default;
            t.sRGBTexture=true;t.mipmapEnabled=false;t.filterMode=FilterMode.Point;
            t.textureCompression=TextureImporterCompression.Uncompressed;
            t.npotScale=TextureImporterNPOTScale.None;t.maxTextureSize=2048;
            t.alphaSource=TextureImporterAlphaSource.FromInput;t.alphaIsTransparency=false;
        }
    }
}
