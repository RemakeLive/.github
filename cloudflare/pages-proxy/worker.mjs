const ORIGIN="https://remakelive.github.io";
const PROJECTS=new Set(["TikTools-app","nnnoiseless","windrust","vizepress","remake-ui","stage-engine"]);
export default {async fetch(request){
  const url=new URL(request.url);
  if(url.hostname!=="remakelive.stream")return new Response("Not found",{status:404});
  if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}});
  if(url.pathname==="/"){url.pathname="/TikTools-app/";return Response.redirect(url,302)}
  const project=url.pathname.split("/")[1];
  if(!PROJECTS.has(project))return new Response("Not found",{status:404});
  if(url.pathname==="/"+project){url.pathname+="/";return Response.redirect(url,308)}
  const upstream=new URL(ORIGIN);upstream.pathname=url.pathname;upstream.search=url.search;
  const headers=new Headers();
  for(const k of ["accept","accept-language","if-none-match","if-modified-since","range","if-range"]){if(request.headers.has(k))headers.set(k,request.headers.get(k))}
  try{
    const res=await fetch(upstream,{method:request.method,headers,redirect:"manual"});
    const out=new Headers(res.headers);out.delete("set-cookie");
    if(res.status>=300&&res.status<400&&out.has("location")){
      const dest=new URL(out.get("location"),upstream);
      if(dest.origin===ORIGIN&&PROJECTS.has(dest.pathname.split("/")[1])){dest.protocol="https:";dest.host=url.host;out.set("location",dest.href)}
    }
    return new Response(res.body,{status:res.status,headers:out});
  }catch{return new Response("Upstream unavailable",{status:502,headers:{"cache-control":"no-store"}})}
}};
