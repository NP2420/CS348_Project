import { useResendSignupLink } from "../../hooks/auth/useAuth.js";

type ResendSignupLinkProps = {
    email: string;
};

function ResendSignupLink({ email }: ResendSignupLinkProps) {
    const resend = useResendSignupLink();

    return (
        <div className="auth-secondary">
            <button
                type="button"
                onClick={() => {
                    resend.mutate({ email });
                }}
                disabled={resend.isPending}
            >
                {resend.isPending ? "Sending..." : "Send the email again"}
            </button>

            {resend.isSuccess && (
                <p role="status" className="auth-notice">
                    Sent. Only the newest link works.
                </p>
            )}
            {resend.isError && <p role="alert">{resend.error.message}</p>}
        </div>
    );
}

export default ResendSignupLink;
