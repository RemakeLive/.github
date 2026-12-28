const ORIGIN="https://remakelive.github.io";
const STUDIO="remakelive-studio";
const PUBLIC="studio";
const LEGACY="TikTools-app";
const PROJECTS=new Set([STUDIO,"nnnoiseless","windrust","vizepress","remake-ui","stage-engine"]);
const ROBOTS=`User-agent: *
Allow: /
Sitemap: https://remakelive.stream/${PUBLIC}/sitemap.xml
`;
export default {async fetch(request){
  const url=new URL(request.url);
  if(url.hostname!=="remakelive.stream")return new Response("Not found",{status:404});
  if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}});
  if(url.pathname==="/robots.txt"){
    return new Response(request.method==="HEAD"?null:ROBOTS,{
      headers:{"content-type":"text/plain; charset=utf-8"}
    });
  }
  if(url.pathname==="/"){url.pathname="/"+PUBLIC+"/";return Response.redirect(url,302)}
  // Crawlers also probe the conventional root path. Serve the same published file.
  if(url.pathname==="/sitemap.xml")url.pathname="/"+PUBLIC+"/sitemap.xml";
  const shortPath=url.pathname.startsWith("/"+PUBLIC+"/");
  if(url.pathname==="/"+PUBLIC){url.pathname+="/";return Response.redirect(url,308)}
  if(shortPath)url.pathname="/"+STUDIO+url.pathname.slice(1+PUBLIC.length);
  const project=url.pathname.split("/")[1];
  // Existing clients validate the legacy manifest URL and reject redirects.
  // Cached HTML and open tabs still load chunks and data from the last build.
  const legacyFile=project===LEGACY&&(
    url.pathname.startsWith("/"+LEGACY+"/updates/")||
    /\.(?:js|css|woff2|wasm|bin|svg|jpg|webp|png|vue)$/i.test(url.pathname)||
    (/\.json$/i.test(url.pathname)&&!/^\/TikTools-app\/(?:site-manifest[.]|api\/)/.test(url.pathname))
  );
  // Only migrate human-facing routes. Keep assets, manifests, APIs and updater URLs stable.
  const tail=url.pathname.slice(project.length+1)||"/";
  const oldPage=project===STUDIO&&!shortPath&&!/^\/(?:updates|api)(?:\/|$)/.test(tail)
    &&(tail==="/sitemap.xml"||/\/(?:[^/.]*|[^/]+\.html?)$/i.test(tail));
  if(oldPage||(project===LEGACY&&!legacyFile)){
    url.pathname="/"+PUBLIC+tail;
    return Response.redirect(url,308);
  }
  if(!PROJECTS.has(project)&&!legacyFile)return new Response("Not found",{status:404});
  if(url.pathname==="/"+project){url.pathname+="/";return Response.redirect(url,308)}
  const upstream=new URL(ORIGIN);upstream.pathname=url.pathname;upstream.search=url.search;
  const headers=new Headers();
  for(const k of ["accept","accept-language","if-none-match","if-modified-since","range","if-range"]){if(request.headers.has(k))headers.set(k,request.headers.get(k))}
  try{
    const res=await fetch(upstream,{method:request.method,headers,redirect:"manual"});
    const out=new Headers(res.headers);out.delete("set-cookie");
    // Keep Cloudflare analytics scripts out of the app and its sandboxed frames.
    if(project===STUDIO&&/^\/(?:app|demo)(?:\/|$)/.test(url.pathname.slice(STUDIO.length+1))
      &&(out.get("content-type")?.includes("text/html")||res.status===304)){
      const cache=out.get("cache-control")||"";
      if(!/\bno-transform\b/i.test(cache))out.set("cache-control",[cache,"no-transform"].filter(Boolean).join(", "));
    }
    if(res.status>=300&&res.status<400&&out.has("location")){
      const dest=new URL(out.get("location"),upstream);
      if(dest.origin===ORIGIN&&PROJECTS.has(dest.pathname.split("/")[1])){
        if(shortPath&&dest.pathname.startsWith("/"+STUDIO+"/"))dest.pathname="/"+PUBLIC+dest.pathname.slice(1+STUDIO.length);
        dest.protocol="https:";dest.host=url.host;out.set("location",dest.href)
      }
    }
    return new Response(res.body,{status:res.status,headers:out});
  }catch{return new Response("Upstream unavailable",{status:502,headers:{"cache-control":"no-store"}})}
}};
