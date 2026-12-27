import { makeHandler } from "./sanitize.mjs";
Deno.serve(makeHandler({app:"waldorf",env:(k:string)=>Deno.env.get(k)}));
