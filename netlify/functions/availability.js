// Storage using context to persist across invocations
// For local dev, data will persist during the Netlify dev session
const storageKey = 'globalsync_data'

// Helper to get storage
const getStorage = () => {
    if (typeof global.globalsyncStorage === 'undefined') {
        global.globalsyncStorage = {
            users: [],
            availabilities: {} // Format: { userId: { date: [slots] } }
        }
    }
    return global.globalsyncStorage
}

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json'
    }

    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        }
    }

    const storage = getStorage()

    // GET - Retrieve data
    if (event.httpMethod === 'GET') {
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                users: storage.users,
                availabilities: storage.availabilities
            })
        }
    }

    // POST - Update availability or register user
    if (event.httpMethod === 'POST') {
        try {
            const body = JSON.parse(event.body)
            const { action, user, userId, date, slots } = body

            if (action === 'register') {
                // Register or update user
                const existingIndex = storage.users.findIndex(u => u.id === user.id)
                if (existingIndex >= 0) {
                    storage.users[existingIndex] = user
                } else {
                    storage.users.push(user)
                }
            } else if (action === 'update') {
                // Update availability for specific date
                if (userId && date && slots !== undefined) {
                    if (!storage.availabilities[userId]) {
                        storage.availabilities[userId] = {}
                    }
                    storage.availabilities[userId][date] = slots
                }
            }

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ success: true })
            }
        } catch (error) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: error.message })
            }
        }
    }

    return {
        statusCode: 405,
        headers,
        body: JSON.stringify({ error: 'Method not allowed' })
    }
}
