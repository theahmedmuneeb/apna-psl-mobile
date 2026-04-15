import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { AuthProvider, useAuth } from "./context";

export { AuthProvider, useAuth };

function isInvalidRefreshTokenError(error: unknown): boolean {
	if (!error || typeof error !== "object" || !("message" in error)) {
		return false;
	}

	const message = String(error.message).toLowerCase();
	return message.includes("invalid refresh token") || message.includes("refresh token not found");
}

function getAuthErrorMessage(error: unknown): string {
	if (error && typeof error === "object" && "message" in error) {
		const message = String(error.message).trim();
		if (message.length > 0) {
			return message;
		}
	}

	return "Something went wrong with authentication. Please try again.";
}

function isEmailNotConfirmedError(error: unknown): boolean {
	const message = getAuthErrorMessage(error).toLowerCase();
	return message.includes("email not confirmed") || message.includes("not confirmed");
}

function isAccountNotFoundError(error: unknown): boolean {
	const message = getAuthErrorMessage(error).toLowerCase();
	return (
		message.includes("user not found") ||
		message.includes("account not found") ||
		message.includes("no user")
	);
}

function isAccountAlreadyExistsResult(user: User | null): boolean {
	if (!user || !("identities" in user)) {
		return false;
	}

	const identities = user.identities;
	return Array.isArray(identities) && identities.length === 0;
}

export async function signOut(): Promise<void> {
	let { error } = await supabase.auth.signOut();

	if (error && isInvalidRefreshTokenError(error)) {
		const localResult = await supabase.auth.signOut({ scope: "local" });
		error = localResult.error;
	}

	if (error) {
		throw error;
	}
}

export async function getSession(): Promise<Session | null> {
	const { data, error } = await supabase.auth.getSession();

	if (error) {
		throw error;
	}

	return data.session ?? null;
}

export async function getUser(): Promise<User | null> {
	const { data, error } = await supabase.auth.getUser();

	if (error) {
		throw error;
	}

	return data.user ?? null;
}

export async function signInWithPassword(
	email: string,
	password: string
): Promise<Session | null> {
	const { data, error } = await supabase.auth.signInWithPassword({
		email,
		password,
	});

	if (error) {
		throw error;
	}

	return data.session ?? null;
}

export async function signUpWithPassword(
	email: string,
	password: string,
	options?: {
		name?: string;
	}
): Promise<{ session: Session | null; user: User | null; isAlreadyRegistered: boolean }> {
	const { data, error } = await supabase.auth.signUp({
		email,
		password,
		options: {
			data: {
				name: options?.name,
			},
		},
	});

	if (error) {
		throw error;
	}

	return {
		session: data.session ?? null,
		user: data.user ?? null,
		isAlreadyRegistered: isAccountAlreadyExistsResult(data.user ?? null),
	};
}

export async function resendSignupConfirmation(email: string): Promise<void> {
	const { error } = await supabase.auth.resend({
		type: "signup",
		email,
	});

	if (error) {
		throw error;
	}
}

export async function requestPasswordReset(email: string): Promise<void> {
	const { error } = await supabase.auth.resetPasswordForEmail(email);

	if (error) {
		throw error;
	}
}

export function onAuthStateChange(
	callback: (event: AuthChangeEvent, session: Session | null) => void
): () => void {
	const {
		data: { subscription },
	} = supabase.auth.onAuthStateChange(callback);

	return () => subscription.unsubscribe();
}

export function useSession(): Session | null {
	const { session } = useAuth();
	return session;
}

export function useCurrentUser(): User | null {
	const { user } = useAuth();
	return user;
}

export { getAuthErrorMessage, isAccountNotFoundError, isEmailNotConfirmedError };
