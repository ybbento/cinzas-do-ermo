using UnityEditor;
using UnityEngine;
namespace Ermo.Production {
    public class ArtImport : AssetPostprocessor {
        // Prevent compression/resize/linear sampling from damaging the canonical pixel atlases.
        void OnPreprocessTexture(){
            if(!assetPath.StartsWith("Assets/Resources/ErmoContent/"))return;
            string name=System.IO.Path.GetFileNameWithoutExtension(assetPath);
            if(name=="freixo"||name=="edrik-portrait")return;
            var t=(TextureImporter)assetImporter;t.textureType=TextureImporterType.Default;
            t.filterMode=FilterMode.Point;t.mipmapEnabled=false;t.textureCompression=TextureImporterCompression.Uncompressed;
            t.npotScale=TextureImporterNPOTScale.None;t.maxTextureSize=4096;t.wrapMode=TextureWrapMode.Clamp;t.alphaIsTransparency=true;
        }
    }
}
