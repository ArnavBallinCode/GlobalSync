import React, { useState, useEffect } from 'react'
import { Clock, Users, Calendar, LogIn, LogOut, Globe, ChevronLeft, ChevronRight, X } from 'lucide-react'
import TimeSlotSelector from './components/TimeSlotSelector'
import AvailabilityOverview from './components/AvailabilityOverview'
import LoginModal from './components/LoginModal'
import './App.css'

function App() {
    const [currentUser, setCurrentUser] = useState(null)
    const [showLoginModal, setShowLoginModal] = useState(false)
    const [allUsers, setAllUsers] = useState([])
    const [availabilities, setAvailabilities] = useState({})
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
    const [weekDates, setWeekDates] = useState([])
    const [loading, setLoading] = useState(false)
    const [projects, setProjects] = useState([])
    const [currentProject, setCurrentProject] = useState(null)
    const [showProjectModal, setShowProjectModal] = useState(false)

    // Generate week dates starting from selected date
    useEffect(() => {
        const dates = []
        const start = new Date(selectedDate)
        for (let i = 0; i < 7; i++) {
            const date = new Date(start)
            date.setDate(start.getDate() + i)
            dates.push(date.toISOString().split('T')[0])
        }
        setWeekDates(dates)
    }, [selectedDate])

    // Load data on mount and when project changes
    useEffect(() => {
        if (currentProject) {
            loadData()
            const interval = setInterval(loadData, 5000) // Refresh every 5 seconds
            return () => clearInterval(interval)
        }
    }, [currentProject])

    // Check for saved user and load projects
    useEffect(() => {
        const savedUser = localStorage.getItem('globalsync_user')
        if (savedUser) {
            setCurrentUser(JSON.parse(savedUser))
        }

        // Load projects
        const savedProjects = localStorage.getItem('globalsync_projects')
        if (savedProjects) {
            const projectList = JSON.parse(savedProjects)
            setProjects(projectList)
            if (projectList.length > 0) {
                const lastProject = localStorage.getItem('globalsync_current_project')
                setCurrentProject(lastProject ? JSON.parse(lastProject) : projectList[0])
            }
        } else {
            // Create default project
            const defaultProject = {
                id: 'default',
                name: 'General Availability',
                description: 'Default project for availability tracking',
                createdAt: new Date().toISOString()
            }
            setProjects([defaultProject])
            setCurrentProject(defaultProject)
            localStorage.setItem('globalsync_projects', JSON.stringify([defaultProject]))
            localStorage.setItem('globalsync_current_project', JSON.stringify(defaultProject))
        }
    }, [])

    const loadData = async () => {
        if (!currentProject) return

        try {
            // Try to load from localStorage first (for demo/local use)
            const localData = localStorage.getItem(`globalsync_data_${currentProject.id}`)
            if (localData) {
                const data = JSON.parse(localData)
                setAllUsers(data.users || [])
                setAvailabilities(data.availabilities || {})
                return
            }

            // Fallback to API
            const response = await fetch('/.netlify/functions/availability')
            if (response.ok) {
                const data = await response.json()
                setAllUsers(data.users || [])
                setAvailabilities(data.availabilities || {})
            }
        } catch (error) {
            console.error('Error loading data:', error)
            // Load from localStorage as fallback
            const localData = localStorage.getItem(`globalsync_data_${currentProject.id}`)
            if (localData) {
                const data = JSON.parse(localData)
                setAllUsers(data.users || [])
                setAvailabilities(data.availabilities || {})
            }
        }
    }

    const saveData = (users, avails) => {
        if (!currentProject) return
        // Save to localStorage for persistence per project
        localStorage.setItem(`globalsync_data_${currentProject.id}`, JSON.stringify({
            users: users,
            availabilities: avails
        }))
    }

    const handleLogin = async (name, timezone) => {
        const user = { name, timezone, id: Date.now().toString() }
        setCurrentUser(user)
        localStorage.setItem('globalsync_user', JSON.stringify(user))
        setShowLoginModal(false)

        // Register user
        const updatedUsers = [...allUsers.filter(u => u.id !== user.id), user]
        setAllUsers(updatedUsers)
        saveData(updatedUsers, availabilities)

        try {
            await fetch('/.netlify/functions/availability', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'register',
                    user
                })
            })
        } catch (error) {
            console.error('Error registering user:', error)
        }
    }

    const handleLogout = () => {
        setCurrentUser(null)
        localStorage.removeItem('globalsync_user')
    }

    const handleAvailabilityChange = async (date, slots) => {
        if (!currentUser) return

        setLoading(true)

        // Update local state immediately
        const updatedAvailabilities = { ...availabilities }
        if (!updatedAvailabilities[currentUser.id]) {
            updatedAvailabilities[currentUser.id] = {}
        }
        updatedAvailabilities[currentUser.id][date] = slots
        setAvailabilities(updatedAvailabilities)
        saveData(allUsers, updatedAvailabilities)

        try {
            await fetch('/.netlify/functions/availability', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'update',
                    userId: currentUser.id,
                    date: date,
                    slots
                })
            })
        } catch (error) {
            console.error('Error updating availability:', error)
        } finally {
            setLoading(false)
        }
    }

    const goToPreviousWeek = () => {
        const date = new Date(selectedDate)
        date.setDate(date.getDate() - 7)
        setSelectedDate(date.toISOString().split('T')[0])
    }

    const goToNextWeek = () => {
        const date = new Date(selectedDate)
        date.setDate(date.getDate() + 7)
        setSelectedDate(date.toISOString().split('T')[0])
    }

    const goToToday = () => {
        setSelectedDate(new Date().toISOString().split('T')[0])
    }

    const handleCreateProject = (name, description) => {
        const newProject = {
            id: `project_${Date.now()}`,
            name,
            description,
            createdAt: new Date().toISOString()
        }
        const updatedProjects = [...projects, newProject]
        setProjects(updatedProjects)
        setCurrentProject(newProject)
        localStorage.setItem('globalsync_projects', JSON.stringify(updatedProjects))
        localStorage.setItem('globalsync_current_project', JSON.stringify(newProject))
        setShowProjectModal(false)
    }

    const handleSwitchProject = (project) => {
        setCurrentProject(project)
        localStorage.setItem('globalsync_current_project', JSON.stringify(project))
        // Reset data for new project
        setAllUsers([])
        setAvailabilities({})
    }

    const handleDeleteProject = (projectId) => {
        if (projects.length === 1) {
            alert("You can't delete the last project!")
            return
        }
        if (confirm('Are you sure you want to delete this project? All data will be lost.')) {
            const updatedProjects = projects.filter(p => p.id !== projectId)
            setProjects(updatedProjects)
            localStorage.setItem('globalsync_projects', JSON.stringify(updatedProjects))
            localStorage.removeItem(`globalsync_data_${projectId}`)

            if (currentProject?.id === projectId) {
                handleSwitchProject(updatedProjects[0])
            }
        }
    }

    return (
        <div className="app">
            <header className="header">
                <div className="header-content">
                    <div className="logo">
                        <Globe size={32} />
                        <h1>GlobalSync</h1>
                    </div>
                    <div className="header-center">
                        {currentProject && (
                            <div className="project-selector">
                                <select
                                    value={currentProject.id}
                                    onChange={(e) => {
                                        const project = projects.find(p => p.id === e.target.value)
                                        if (project) handleSwitchProject(project)
                                    }}
                                    className="project-dropdown"
                                >
                                    {projects.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                                <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setShowProjectModal(true)}
                                    title="Create New Project"
                                >
                                    +
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="header-right">
                        {currentUser ? (
                            <div className="user-info">
                                <span className="user-name">{currentUser.name}</span>
                                <span className="user-timezone">{currentUser.timezone}</span>
                                <button className="btn btn-secondary" onClick={handleLogout}>
                                    <LogOut size={16} />
                                    Logout
                                </button>
                            </div>
                        ) : (
                            <button className="btn btn-primary" onClick={() => setShowLoginModal(true)}>
                                <LogIn size={16} />
                                Login
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="main-content">
                <div className="container">
                    <div className="intro-section">
                        <h2>Find the Perfect Meeting Time Across Time Zones</h2>
                        <p>Mark your availability and instantly see when everyone is free</p>
                    </div>

                    <div className="week-navigation">
                        <button className="btn btn-secondary" onClick={goToPreviousWeek}>
                            <ChevronLeft size={20} />
                            Previous Week
                        </button>
                        <button className="btn btn-secondary" onClick={goToToday}>
                            Today
                        </button>
                        <button className="btn btn-secondary" onClick={goToNextWeek}>
                            Next Week
                            <ChevronRight size={20} />
                        </button>
                    </div>

                    <div className="week-calendar">
                        {weekDates.map((date, index) => {
                            const dateObj = new Date(date)
                            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' })
                            const dayNum = dateObj.getDate()
                            const monthName = dateObj.toLocaleDateString('en-US', { month: 'short' })
                            const isSelected = date === selectedDate
                            const isToday = date === new Date().toISOString().split('T')[0]

                            return (
                                <div
                                    key={date}
                                    className={`week-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                                    onClick={() => setSelectedDate(date)}
                                >
                                    <div className="day-name">{dayName}</div>
                                    <div className="day-number">{dayNum}</div>
                                    <div className="day-month">{monthName}</div>
                                </div>
                            )
                        })}
                    </div>

                    <div className="stats-bar">
                        <div className="stat">
                            <Users size={20} />
                            <span>{allUsers.length} {allUsers.length === 1 ? 'person' : 'people'} tracking</span>
                        </div>
                        <div className="stat">
                            <Calendar size={20} />
                            <span>{new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                        </div>
                    </div>

                    {!currentUser && (
                        <div className="login-prompt">
                            <p>👋 Please login to mark your availability</p>
                            <button className="btn btn-primary" onClick={() => setShowLoginModal(true)}>
                                Get Started
                            </button>
                        </div>
                    )}

                    {currentUser && (
                        <TimeSlotSelector
                            date={selectedDate}
                            userTimezone={currentUser.timezone}
                            currentSlots={availabilities[currentUser.id]?.[selectedDate] || []}
                            onSlotsChange={handleAvailabilityChange}
                            loading={loading}
                        />
                    )}

                    <AvailabilityOverview
                        date={selectedDate}
                        users={allUsers}
                        availabilities={availabilities}
                    />
                </div>
            </main>

            {showLoginModal && (
                <LoginModal
                    onLogin={handleLogin}
                    onClose={() => setShowLoginModal(false)}
                />
            )}

            {showProjectModal && (
                <ProjectModal
                    onCreateProject={handleCreateProject}
                    onClose={() => setShowProjectModal(false)}
                />
            )}

            {currentProject && projects.length > 1 && (
                <div className="project-manager">
                    <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteProject(currentProject.id)}
                    >
                        Delete Current Project
                    </button>
                </div>
            )}
        </div>
    )
}

function ProjectModal({ onCreateProject, onClose }) {
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')

    const handleSubmit = (e) => {
        e.preventDefault()
        if (name.trim()) {
            onCreateProject(name.trim(), description.trim())
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <button className="modal-close" onClick={onClose}>
                    <X size={24} />
                </button>

                <h2>Create New Project</h2>
                <p className="modal-subtitle">Set up a new meeting or event</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="project-name">Project Name</label>
                        <input
                            id="project-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., Team Meeting, Conference Planning"
                            className="form-input"
                            autoFocus
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="project-description">Description (Optional)</label>
                        <textarea
                            id="project-description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief description of this project"
                            className="form-input"
                            rows="3"
                        />
                    </div>

                    <button type="submit" className="btn btn-primary btn-full">
                        Create Project
                    </button>
                </form>
            </div>
        </div>
    )
}

export default App
