/* Wolf Lasermark — Formular-Versand und Datei-Upload ohne Firebase-SDK.
   REST-Aufrufe erst beim Absenden/Hochladen: nichts wird im Browser gespeichert (§ 25 TDDDG). */
(function(){
  var BUCKET='auftrage-edc6d.firebasestorage.app';

  // fields: {name, email, ..., _subject}. Throws on failure (callers offer mailto).
  // Single switch point for the transport: still Formspree until our own relay is installed.
  async function sendAnfrage(form, fields){
    var fd=new FormData();
    Object.keys(fields).forEach(function(k){ fd.append(k, fields[k]==null?'':String(fields[k])); });
    fd.append('_replyto', fields.email||'');
    var r=await fetch('https://formspree.io/f/xpqjjobb',{method:'POST',headers:{'Accept':'application/json'},body:fd});
    var data=null; try{ data=await r.json(); }catch(e){}
    if(!r.ok || (data && data.ok===false)) throw new Error('Send failed ('+r.status+')');
  }

  // Resolves to the public download URL. onProgress(0..1) is optional.
  function upload(blob, path, contentType, onProgress){
    return new Promise(function(resolve,reject){
      var x=new XMLHttpRequest(), base='https://firebasestorage.googleapis.com/v0/b/'+BUCKET+'/o';
      x.open('POST', base+'?uploadType=media&name='+encodeURIComponent(path));
      x.setRequestHeader('Content-Type', contentType||blob.type||'application/octet-stream');
      if(onProgress) x.upload.onprogress=function(e){ if(e.lengthComputable) onProgress(e.loaded/e.total); };
      x.onerror=function(){ reject(new Error('Upload: Netzwerkfehler')); };
      x.onload=function(){
        try{
          if(x.status!==200) throw new Error('Upload failed ('+x.status+')');
          var token=String(JSON.parse(x.responseText).downloadTokens||'').split(',')[0];
          if(!token) throw new Error('Upload: kein Token');
          resolve(base+'/'+encodeURIComponent(path)+'?alt=media&token='+token);
        }catch(e){ reject(e); }
      };
      x.send(blob);
    });
  }
  window.WLNet={sendAnfrage:sendAnfrage, upload:upload};
})();
