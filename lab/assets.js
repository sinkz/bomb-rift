const archive=document.getElementById('archive');
const files=archive&&JSON.parse(archive.textContent);

// The file:// edition stores each binary once. Only the selected guardians
// are inflated, so opening the gallery does not decode the entire cast.
export function asset(path){
  return files?files[path]:path;
}
export async function binary(path){
  if(!files){
    const response=await fetch(path);
    if(!response.ok)throw Error('Arquivo indisponível · '+path);
    return response.arrayBuffer();
  }
  const raw=atob(files[path]);
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
export function download(buffer,name){
  const a=document.createElement('a');
  a.download=name;
  a.href=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'}));
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
