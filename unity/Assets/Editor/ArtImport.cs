using UnityEditor;
using UnityEngine;
namespace Ermo.Production {
    public class ArtImport : AssetPostprocessor {
        // Prevent compression/resize/linear sampling from damaging the canonical pixel atlases.
        void OnPreprocessTexture(){
            if(!assetPath.StartsWith("Assets/Resources/ErmoContent/")&&!assetPath.StartsWith("Assets/Resources/Vale15/"))return;
            string name=System.IO.Path.GetFileNameWithoutExtension(assetPath);
            if(name=="freixo")return;
            var t=(TextureImporter)assetImporter;t.textureType=TextureImporterType.Default;
            if(name=="edrik-portrait"){
                t.filterMode=FilterMode.Bilinear;t.npotScale=TextureImporterNPOTScale.None;t.maxTextureSize=2048;
                t.mipmapEnabled=false;t.wrapMode=TextureWrapMode.Clamp;t.textureCompression=TextureImporterCompression.Uncompressed;
                return;
            }
            t.filterMode=FilterMode.Point;t.mipmapEnabled=false;t.textureCompression=TextureImporterCompression.Uncompressed;
            t.npotScale=TextureImporterNPOTScale.None;t.maxTextureSize=4096;t.wrapMode=TextureWrapMode.Clamp;t.alphaIsTransparency=true;
        }
    }
}
