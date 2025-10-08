import Redis from 'ioredis';
export interface Cache { get(key:string):Promise<string|null>; set(key:string, value:string, ttlSeconds:number):Promise<void>; }
export class MemoryCache implements Cache {
  private store = new Map<string,{value:string;expiresAt:number}>();
  async get(key:string){ const hit=this.store.get(key); if(!hit) return null; if(Date.now()>hit.expiresAt){ this.store.delete(key); return null; } return hit.value; }
  async set(key:string,value:string,ttl:number){ this.store.set(key,{value,expiresAt:Date.now()+ttl*1000}); }
}
export class RedisCache implements Cache {
  private client: Redis;
  constructor(url:string){ this.client = new Redis(url); }
  get(key:string){ return this.client.get(key); }
  async set(key:string,value:string,ttl:number){ await this.client.set(key,value,'EX',ttl); }
}
