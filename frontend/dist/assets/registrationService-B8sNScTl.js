import{a as s}from"./api-DlZQDSOM.js";async function n(t){return(await s.post("/registrations",t)).data}async function r(){return(await s.get("/registrations/me")).data}export{n as c,r as g};
