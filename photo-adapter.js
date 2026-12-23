'use strict';
// Integration boundary. The offline build has no provider, credentials or network calls.
// A configured build supplies an async provider on explicit user action, after consent.
// It must return an actual image Blob. No fallback image is ever synthesized.
function photoAdapter(provider=null){
  return Object.freeze({
    available:typeof provider?.generate==='function',
    async generate({prompt,language,ratio,references},signal){
      if(typeof provider?.generate!=='function')throw Error('Chưa cấu hình dịch vụ tạo ảnh.');
      if(!prompt?.trim())throw Error('Thiếu yêu cầu tạo ảnh.');
      if(!Array.isArray(references)||references.some(r=>!(r.file instanceof Blob)||!r.role))
        throw Error('Danh sách ảnh tham chiếu không hợp lệ.');
      signal?.throwIfAborted();
      const image=await provider.generate({prompt,language,ratio,references},{signal});
      signal?.throwIfAborted();
      if(!(image instanceof Blob)||!/^image\/(png|jpeg|webp)$/.test(image.type))throw Error('Dịch vụ chưa trả về ảnh hợp lệ.');
      const probe=await createImageBitmap(image);
      probe.close();
      return image;
    }
  });
}
