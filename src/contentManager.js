import * as fs from 'fs'; // Import fs for default usage

export class ContentManager {
    constructor(contentFile = 'out/magazine-content.json', fsUtils = null) {
        this.contentFile = contentFile;
        // Use provided fs utilities or default to Node's fs module
        this.fsUtils = fsUtils || {
            existsSync: fs.existsSync,
            readFileSync: fs.readFileSync,
            writeFileSync: fs.writeFileSync,
        };
        this.loadContent();
    }

    loadContent() {
        try {
            if (this.fsUtils.existsSync(this.contentFile)) {
                this.content = JSON.parse(this.fsUtils.readFileSync(this.contentFile, 'utf8'));
            } else {
                this.content = {
                    metadata: {
                        title: "My Personal Magazine",
                        author: "Your Name",
                        description: "A monthly compilation of my interests, discoveries, and insights."
                    },
                    articles: [],
                    interests: [],
                    chatHighlights: [],
                    claudeChats: [] // Add new field for Claude chats
                };
            }
            // Ensure claudeChats array exists if loading from an older file
            if (!this.content.claudeChats) {
                this.content.claudeChats = [];
            }
            this.content.claudeChats = this.content.claudeChats.map(chat => ({
                ...chat,
                selected: chat?.selected ?? false
            }));
        } catch (error) {
            console.error('Error loading content:', error);
            this.content = { metadata: {}, articles: [], interests: [], chatHighlights: [], claudeChats: [] };
        }
    }

    saveContent(silent = false) {
        try {
            this.fsUtils.writeFileSync(this.contentFile, JSON.stringify(this.content, null, 2));
            if (!silent) {
                console.log('Content saved successfully!');
            }
        } catch (error) {
            console.error('Error saving content:', error);
        }
    }

    addArticle(title, content, category = "General", author = null, tags = []) {
        const article = {
            id: Date.now().toString(),
            title,
            content,
            category,
            author,
            tags,
            dateAdded: new Date().toISOString(),
            wordCount: this.countWords(content)
        };

        this.content.articles.push(article);
        this.saveContent();
        console.log(`Added article: "${title}" (${article.wordCount} words)`);
        return article.id;
    }

    addInterest(topic, description, priority = "medium") {
        const interest = {
            id: Date.now().toString(),
            topic,
            description,
            priority,
            dateAdded: new Date().toISOString()
        };

        this.content.interests.push(interest);
        this.saveContent();
        console.log(`Added interest: "${topic}"`);
        return interest.id;
    }

    addChatHighlight(title, conversation, insights, category = "General") {
        const highlight = {
            id: Date.now().toString(),
            title,
            conversation,
            insights,
            category,
            dateAdded: new Date().toISOString()
        };

        this.content.chatHighlights.push(highlight);
        this.saveContent();
        console.log(`Added chat highlight: "${title}"`);
        return highlight.id;
    }

    countWords(text) {
        return text.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(word => word.length > 0).length;
    }

    importClaudeChatsFromFile(filePath) {
        try {
            if (!this.fsUtils.existsSync(filePath)) {
                console.error(`Error: File not found at ${filePath}`);
                return 0;
            }

            const fileContent = this.fsUtils.readFileSync(filePath, 'utf8');
            const importedChats = JSON.parse(fileContent);

            if (!Array.isArray(importedChats)) {
                console.error('Error: Expected an array of chats from the JSON file.');
                return 0;
            }

            let successfullyImportedCount = 0;
            for (const chat of importedChats) {
                if (chat && chat.uuid && chat.name && Array.isArray(chat.chat_messages)) {
                    const conversation = chat.chat_messages.map(msg => ({
                        sender: msg.sender,
                        text: msg.text,
                        timestamp: msg.created_at
                    }));

                    const newClaudeChat = {
                        id: chat.uuid, // Use Claude's UUID as the ID
                        title: chat.name,
                        conversation: conversation,
                        // Assuming 'insights' and 'category' might be added later or manually
                        insights: "", // Default or to be filled manually
                        category: "Claude Import", // Default category
                        dateAdded: chat.created_at || new Date().toISOString(), // Use Claude's creation date
                        originalImportDate: new Date().toISOString(), // Mark when it was imported
                        selected: false
                    };

                    // Avoid duplicates based on ID
                    if (!this.content.claudeChats.find(existingChat => existingChat.id === newClaudeChat.id)) {
                        this.content.claudeChats.push(newClaudeChat);
                        successfullyImportedCount++;
                    }
                } else {
                    console.warn('Skipping chat due to missing essential fields (uuid, name, or chat_messages):', chat);
                }
            }

            if (successfullyImportedCount > 0) {
                this.saveContent();
                console.log(`Successfully imported ${successfullyImportedCount} Claude chats from ${filePath}.`);
            } else {
                console.log(`No new Claude chats were imported from ${filePath}.`);
            }
            return successfullyImportedCount;

        } catch (error) {
            console.error(`Error importing Claude chats from ${filePath}:`, error);
            return 0;
        }
    }

    toggleClaudeChatSelection(chatId) {
        const chat = this.content.claudeChats.find(existingChat => existingChat.id === chatId);
        if (!chat) {
            return null;
        }

        chat.selected = !chat.selected;
        this.saveContent(true);
        return chat.selected;
    }

    setClaudeChatSelection(chatId, selected) {
        const chat = this.content.claudeChats.find(existingChat => existingChat.id === chatId);
        if (!chat) {
            return false;
        }

        chat.selected = Boolean(selected);
        this.saveContent(true);
        return true;
    }
}
