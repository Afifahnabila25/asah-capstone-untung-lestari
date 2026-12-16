import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { authorizeLiveRequest } from "../src/lib/server/authorization";

afterEach(() => { vi.unstubAllGlobals(); });
describe("otorisasi dashboard", () => {
  it("menolak request tanpa bearer", async () => {
    const fetchMock=vi.fn();
    vi.stubGlobal("fetch",fetchMock);
    const result=await authorizeLiveRequest(new Request("http://localhost/api/metadata"));
    expect(result).toEqual({authorized:false,status:401,code:"AUTH_REQUIRED"});
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("menolak sesi tidak valid", async () => {
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(null,{status:401})));
    const result=await authorizeLiveRequest(new Request("http://localhost/api/metadata",{headers:{Authorization:"Bearer sample"}}));
    expect(result).toEqual({authorized:false,status:401,code:"INVALID_SESSION"});
  });
  it("mengizinkan akun aktif dengan identitas valid", async () => {
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({success:true,data:{id:1,username:"test"}})));
    const result=await authorizeLiveRequest(new Request("http://localhost/api/metadata",{headers:{Authorization:"Bearer sample"}}));
    expect(result).toEqual({authorized:true});
  });
});
