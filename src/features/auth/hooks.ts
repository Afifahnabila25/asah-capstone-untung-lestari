"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { authAdapter } from "@/lib/auth";
import type { LoginRequest, LoginResponse, User } from "@/types/contract";

export function useMe(enabled = true) {
  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => api<User>(endpoints.me),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: LoginRequest) => api<LoginResponse>(endpoints.login, { method: "POST", body }),
    onSuccess: (data) => {
      authAdapter.save(data.access_token);
      qc.setQueryData(["auth", "me"], data.user);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: () => api<null>(endpoints.logout, { method: "POST" }).catch(() => null),
    onSettled: () => {
      authAdapter.clear();
      qc.clear();
      router.replace("/login");
    },
  });
}
