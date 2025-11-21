import EPUBMagazineGenerator from './epub_generator.js';

export class MagazineGenerator {
    constructor(contentManager, articleGenerator) {
        this.contentManager = contentManager;
        this.articleGenerator = articleGenerator;
    }

    formatChatForEPUB(chat) {
        let content = '';
        
        // Add insights if available
        if (chat.insights && chat.insights.trim()) {
            content += `<div class="chat-insights">
                <h2>Key Insights</h2>
                <p>${chat.insights}</p>
            </div>`;
        }
        
        // Add conversation
        content += '<div class="chat-conversation">';
        content += '<h2>Conversation</h2>';
        
        if (chat.conversation && chat.conversation.length > 0) {
            chat.conversation.forEach(message => {
                const senderClass = message.sender === 'human' ? 'human-message' : 'assistant-message';
                const senderLabel = message.sender === 'human' ? 'You' : 'Claude';
                
                content += `<div class="message ${senderClass}">
                    <div class="message-sender">${senderLabel}:</div>
                    <div class="message-text">${this.escapeHtml(message.text)}</div>
                </div>`;
            });
        } else {
            content += '<p><em>No conversation content available.</em></p>';
        }
        
        content += '</div>';
        
        // Add metadata
        content += `<div class="chat-metadata">
            <p><strong>Date:</strong> ${new Date(chat.dateAdded).toLocaleDateString()}</p>
            <p><strong>Category:</strong> ${chat.category}</p>
            <p><strong>Messages:</strong> ${chat.conversation ? chat.conversation.length : 0}</p>
        </div>`;
        
        return content;
    }
    
    escapeHtml(text) {
        if (!text) return '';
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/\n/g, '<br/>');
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

        // Add selected Claude chats
        this.contentManager.content.claudeChats
            .filter(chat => chat.selectedForEpub)
            .forEach(chat => {
                const chatContent = this.formatChatForEPUB(chat);
                generator.addArticle(
                    chat.title,
                    chatContent,
                    "Claude Conversation",
                    chat.category
                );
            });

        // Generate the EPUB file
        const date = new Date();
        const outputPath = `./out/magazine-${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}.epub`;

        return generator.generateEPUB(outputPath);
    }
}
