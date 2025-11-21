import { ContentManager } from '../src/contentManager.js';
import { jest } from '@jest/globals';

describe('ContentManager - Claude Chat Selections', () => {
    let contentManager;
    let mockFs;
    const mockContentFile = 'out/test-selections-content.json';

    const mockContentWithoutSelections = {
        claudeChats: [
            { id: '1', title: 'Chat 1', selectedForEpub: true },
            { id: '2', title: 'Chat 2' }
        ]
    };

    const mockContentWithSelections = {
        claudeChats: [
            { id: '1', title: 'Chat 1', selectedForEpub: true },
            { id: '2', title: 'Chat 2', selectedForEpub: false }
        ]
    };

    beforeEach(() => {
        mockFs = {
            existsSync: jest.fn(),
            readFileSync: jest.fn(),
            writeFileSync: jest.fn(),
        };
        jest.clearAllMocks();
    });

    test('should initialize selectedForEpub to false for chats missing the property (backward compatibility)', () => {
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readFileSync.mockReturnValue(JSON.stringify(mockContentWithoutSelections));

        contentManager = new ContentManager(mockContentFile, mockFs);

        expect(contentManager.content.claudeChats[0].selectedForEpub).toBe(true);
        expect(contentManager.content.claudeChats[1].selectedForEpub).toBe(false);
    });

    test('toggleClaudeChatSelectionInMemory should flip the selectedForEpub status', () => {
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readFileSync.mockReturnValue(JSON.stringify(mockContentWithSelections));
        contentManager = new ContentManager(mockContentFile, mockFs);

        // Toggle chat 2 from false to true
        contentManager.toggleClaudeChatSelectionInMemory('2');
        expect(contentManager.content.claudeChats.find(c => c.id === '2').selectedForEpub).toBe(true);
        
        // Toggle chat 1 from true to false
        contentManager.toggleClaudeChatSelectionInMemory('1');
        expect(contentManager.content.claudeChats.find(c => c.id === '1').selectedForEpub).toBe(false);
    });

    test('toggleClaudeChatSelectionInMemory should not call saveContent', () => {
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readFileSync.mockReturnValue(JSON.stringify(mockContentWithSelections));
        contentManager = new ContentManager(mockContentFile, mockFs);
        
        contentManager.toggleClaudeChatSelectionInMemory('1');
        
        expect(mockFs.writeFileSync).not.toHaveBeenCalled();
    });

    test('saveContent should persist the selection changes', () => {
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readFileSync.mockReturnValue(JSON.stringify(mockContentWithSelections));
        contentManager = new ContentManager(mockContentFile, mockFs);

        // Make a change
        contentManager.toggleClaudeChatSelectionInMemory('2');
        
        // Save
        contentManager.saveContent();

        const savedData = JSON.parse(mockFs.writeFileSync.mock.calls[0][1]);
        expect(savedData.claudeChats.find(c => c.id === '2').selectedForEpub).toBe(true);
    });
});