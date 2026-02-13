import { Link } from 'react-router-dom';

/**
 * Parses text and replaces @mentions with Link components.
 * @param {string} content 
 * @returns {Array} Array of strings and React components
 */
export const parseContentWithMentions = (content) => {
    if (!content) return null;

    // Regex to match @username (assuming alphanumeric + underscore)
    const mentionRegex = /(@[a-zA-Z0-9_]+)/g;
    const parts = content.split(mentionRegex);

    return parts.map((part, index) => {
        if (part.match(mentionRegex)) {
            const username = part.substring(1); // remove @
            return (
                <Link
                    key={index}
                    to={`/profile/${username}`}
                    className="text-primary hover:underline font-semibold"
                    onClick={(e) => e.stopPropagation()} // Prevent bubbling if inside a clickable card
                >
                    {part}
                </Link>
            );
        }
        return part;
    });
};
