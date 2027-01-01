using System;
using UnityEditor;
using UnityEngine;
namespace Ermo.Production {
    // Atlases use exact source pixels and the terrain is 2050px wide; default 2048
    // max size / NPOT resampling would invalidate sprite rectangles.
    public sealed class PixelImports : AssetPostprocessor {
        const string Root="Assets/Resources/ErmoContent/";
        static bool IsPixel(string path)=>(path.StartsWith(Root,StringComparison.Ordinal)||path.StartsWith("Assets/Resources/Vale15/",StringComparison.Ordinal))&&path.EndsWith(".png",StringComparison.OrdinalIgnoreCase)&&!path.EndsWith("edrik-portrait.png",StringComparison.OrdinalIgnoreCase)&&!path.EndsWith("gear-catalog.png",StringComparison.OrdinalIgnoreCase);
        static bool Correct(TextureImporter t){
            bool changed=t.textureType!=TextureImporterType.Default||t.maxTextureSize!=4096||t.npotScale!=TextureImporterNPOTScale.None||t.filterMode!=FilterMode.Point||t.textureCompression!=TextureImporterCompression.Uncompressed||t.mipmapEnabled;
            t.textureType=TextureImporterType.Default;t.maxTextureSize=4096;t.npotScale=TextureImporterNPOTScale.None;t.filterMode=FilterMode.Point;t.textureCompression=TextureImporterCompression.Uncompressed;t.mipmapEnabled=false;
            return changed;
        }
        void OnPreprocessTexture(){if(IsPixel(assetPath)&&assetImporter is TextureImporter t)Correct(t);}
        public static void Ensure(){
            foreach(string guid in AssetDatabase.FindAssets("t:Texture2D",new[]{Root.TrimEnd('/'),"Assets/Resources/Vale15"})){
                string path=AssetDatabase.GUIDToAssetPath(guid);if(IsPixel(path)&&AssetImporter.GetAtPath(path) is TextureImporter t&&Correct(t))t.SaveAndReimport();
            }
        }
    }
}
