import { UserProfile } from "@/types/server";
import { server } from "@/lib/server";

export const getProfile = async (token: string | null): Promise<UserProfile | null> => {
    const profileRes = await server.get<UserProfile | null>("/profile/me", token);
    if (!profileRes.success) {
        throw new Error(profileRes.message || "Failed to fetch user profile");
    }

    const profile = profileRes.data;

    return profile;
};
