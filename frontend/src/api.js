const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/,'');
let csrf = '';
export async function api(path, method='GET', body) {
  const response = await fetch(`${base}/api/${path}`, {method,credentials:'include',headers:{'Content-Type':'application/json',...(method!=='GET'?{'X-CSRFToken':csrf}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data = response.status===204 ? null : await response.json();
  if (!response.ok) throw new Error(typeof data?.detail==='string'?data.detail:JSON.stringify(data));
  if (data?.csrf) csrf=data.csrf;
  return data;
}
