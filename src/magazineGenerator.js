import EPUBMagazineGenerator from './epub_generator.js';

function escapeHtml(text = '') {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderConversation(conversation) {
    if (!Array.isArray(conversation) || conversation.length === 0) {
        return '<p><em>No conversation available.</em></p>';
    }

    return conversation.map(message => {
        const sender = escapeHtml(message?.sender || 'Unknown');
        const text = escapeHtml(message?.text || '').replace(/\n/g, '<br/>');
        const timestamp = message?.timestamp ? `<span class="timestamp">${escapeHtml(new Date(message.timestamp).toLocaleString())}</span>` : '';
        const timestampLine = timestamp ? `<br/><small>${timestamp}</small>` : '';
        return `<p><strong>${sender}:</strong> ${text}${timestampLine}</p>`;
    }).join('\n');
}

export class MagazineGenerator {
    constructor(contentManager, articleGenerator) {
        this.contentManager = contentManager;
        this.articleGenerator = articleGenerator;
    }

    generateMagazine() {
        console.log('Generating magazine...');

        // Auto-generate articles from collected content
        this.articleGenerator.generateInterestArticle();
        this.articleGenerator.generateChatHighlightsArticle();

        const generator = new EPUBMagazineGenerator();

        // Initialize with metadata
        generator.initializeEPUB(
            this.contentManager.content.metadata.title,
            this.contentManager.content.metadata.author,
            this.contentManager.content.metadata.description
        );

        // Add all articles
        this.contentManager.content.articles.forEach(article => {
            generator.addArticle(
                article.title,
                article.content,
                article.author,
                article.category
            );
        });

        const selectedClaudeChats = this.contentManager.content.claudeChats.filter(chat => chat.selected);
        selectedClaudeChats.forEach(chat => {
            const insightsSection = chat.insights
                ? `<section><h3>Insights</h3><p>${escapeHtml(chat.insights).replace(/\n/g, '<br/>')}</p></section>`
                : '';
            const conversationSection = `<section><h3>Conversation Transcript</h3>${renderConversation(chat.conversation)}</section>`;
            const chatContent = `
                <article class="claude-chat">
                    <h2>${escapeHtml(chat.title || 'Claude Chat')}</h2>
                    ${insightsSection}
                    ${conversationSection}
                </article>
            `.trim();

            generator.addArticle(
                `Claude Chat: ${chat.title || 'Untitled Conversation'}`,
                chatContent,
                chat.author || 'Claude AI',
                chat.category || 'Claude Chats'
            );
        });

        // Generate the EPUB file
        const date = new Date();
        const outputPath = `./out/magazine-${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}.epub`;

        return generator.generateEPUB(outputPath);
    }
}
