import { Router } from "express";

import { getSentEmails } from "../lib/mailer.js";

// Mounted only when config.env === "test"
export const testRouter = Router();

testRouter.get("/last-email", (req, res) => {
    const to = typeof req.query.to === "string" ? req.query.to : "";
    const subjectContains = typeof req.query.subject === "string" ? req.query.subject : undefined;

    const emails = getSentEmails(to).filter(
        (email) => !subjectContains || email.subject.includes(subjectContains),
    );
    const latest = emails.at(-1);

    if (!latest) {
        res.status(404).json({ error: "No matching email found" });
        return;
    }

    res.status(200).json(latest);
});
