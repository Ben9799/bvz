/* Wolf Lasermark — Formular-Versand und Datei-Upload ohne Firebase-SDK.
   REST-Aufrufe erst beim Absenden/Hochladen: nichts wird im Browser gespeichert (§ 25 TDDDG). */
(function(){
  var BUCKET='auftrage-edc6d.firebasestorage.app';

  // fields: {name, email, ..., _subject}. Throws on failure (callers offer mailto).
  // Creates one document in Firestore "web-anfragen" (rules: create only); the relay on our
  // machine mails it to info@ and deletes it (WL_projekt scripts/firebase-sync/web-anfragen-relay.js).
  // form must be one of the names allowed in firestore.rules.
  async function sendAnfrage(form, fields){
    var payload={};
    Object.keys(fields).forEach(function(k){ if(k[0]!=='_') payload[k]=fields[k]==null?'':String(fields[k]); });
    var r=await fetch('https://firestore.googleapis.com/v1/projects/auftrage-edc6d/databases/(default)/documents/web-anfragen?key=AIzaSyBLSp0en7wDD_71PF1n3qYXPF0YNTEWmIc',{
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({fields:{
        form:{stringValue:form},
        subject:{stringValue:String(fields._subject||'Neue Anfrage').slice(0,250)},
        email:{stringValue:String(fields.email||'').trim().slice(0,200)},
        payload:{stringValue:JSON.stringify(payload)}
      }})
    });
    if(!r.ok) throw new Error('Send failed ('+r.status+')');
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
