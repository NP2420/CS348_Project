import type { ApiError } from "../../api/client.js";

// Field messages say what to fix, so show those instead of the generic "Invalid request".
function ServerError({ error }: { error: ApiError }) {
    const fieldMessages = error.fieldErrors ? Object.values(error.fieldErrors).flat() : [];

    return (
        <div className="form-errors" role="alert">
            {fieldMessages.length > 0 ? (
                fieldMessages.map((message) => <p key={message}>{message}</p>)
            ) : (
                <p>{error.message}</p>
            )}
        </div>
    );
}

export default ServerError;
