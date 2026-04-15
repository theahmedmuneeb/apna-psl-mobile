import { server } from "@/lib/server";
import { UserProfile } from "@/types/server";

export const setTeam = async (token: string, teamId: string) => {
    const res = await server.post<UserProfile | null>("/profile/team", { teamId }, token);
    if (!res.success || !res.data) {
        throw new Error(res.message || "Failed to set team");
    }
    return res.data;
}