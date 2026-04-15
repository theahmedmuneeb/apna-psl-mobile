import { server } from "@/lib/server";
import { PSLTeam } from "@/types/server";

export const getAllTeams = async (token: string)=>{
    const teamsRes = await server.get<PSLTeam[] | null>("/teams", token);
    if(!teamsRes.success || !teamsRes.data){
        throw new Error(teamsRes.message || "Failed to fetch teams");
    }
    return teamsRes.data;
}