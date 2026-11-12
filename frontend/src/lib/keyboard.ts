// True when the key press happened in something you type into, where keys like
// Delete and Backspace must keep their normal meaning.
export function isTyping(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT")
    );
}

// True while a menu, list or dialog has the keyboard (a dropdown that is open, the
// shortcuts dialog), so single-letter shortcuts stay out of its way.
export function inOverlay(target: EventTarget | null): boolean {
    return (
        document.querySelector("dialog[open], .dropdown-menu") !== null ||
        (target instanceof Element && target.closest("[role=menu], [role=listbox]") !== null)
    );
}

// True when the key press is aimed at a button or link, which already does
// something with Enter and Space.
export function onControl(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest("button, a, summary") !== null;
}
