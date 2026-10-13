import { useCurrentUser } from "../hooks/auth/useAuth.js";

function Home() {
    const { data } = useCurrentUser();

    if (!data) {
        return null;
    }

    return (
        <main className="mx-auto max-w-2xl p-6">
            <h1 className="font-display text-2xl font-semibold text-ink">
                Welcome, {data.user.name}
            </h1>
        </main>
    );
}

export default Home;
