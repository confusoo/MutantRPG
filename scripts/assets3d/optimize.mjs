import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readdir, readFile, writeFile } from 'node:fs/promises';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
for (const f of await readdir('public/assets3d')) {
  if (!f.endsWith('.glb')) continue;
  const path = 'public/assets3d/' + f,
    source = await readFile(path);
  const doc = await io.readBinary(source);
  if (doc.getRoot().listExtensionsRequired().length) continue;
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const output = await io.writeBinary(doc);
  const check = await io.readBinary(output);
  if (
    !check.getRoot().listMeshes().length ||
    check.getRoot().listSkins().length !== doc.getRoot().listSkins().length
  )
    throw Error(path);
  console.log(f, source.length, '->', output.length);
  await writeFile(path, output);
}
