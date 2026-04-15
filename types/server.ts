export type PSLTeam = {
    id: string
    name: string
    short: string
    logo: string
}

export type UserProfile = {
    id: string;
    fullName: string;
    cnic: string;
    dateOfBirth: string | null;
    gender: "male" | "female" | "other" | "prefer_not_to_say" | null;
    city: string | null;
    address: string | null;
    team: PSLTeam | null;
    wallet: string | null;
}

export type Story = {
    id: string;
    title: string;
    content: string;
    thumbnail: string;
    isFeatured: boolean;
    createdById: string;
    updatedById: string;
    createdAt: string;
    updatedAt: string;
}