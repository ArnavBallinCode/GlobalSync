import React, { useState, useEffect } from 'react'
import { Clock, Save } from 'lucide-react'
import './TimeSlotSelector.css'

function TimeSlotSelector({ date, userTimezone, currentSlots, onSlotsChange, loading }) {
    const [selectedSlots, setSelectedSlots] = useState(currentSlots)
    const [isDragging, setIsDragging] = useState(false)
    const [dragMode, setDragMode] = useState(null) // 'add' or 'remove'

    useEffect(() => {
        setSelectedSlots(currentSlots)
    }, [currentSlots])

    const hours = Array.from({ length: 24 }, (_, i) => i)

    const formatHour = (hour) => {
        if (hour === 0) return '12 AM'
        if (hour < 12) return `${hour} AM`
        if (hour === 12) return '12 PM'
        return `${hour - 12} PM`
    }

    const handleSlotMouseDown = (hour) => {
        const isSelected = selectedSlots.includes(hour)
        setDragMode(isSelected ? 'remove' : 'add')
        setIsDragging(true)
        toggleSlot(hour, !isSelected)
    }

    const handleSlotMouseEnter = (hour) => {
        if (isDragging) {
            const isSelected = selectedSlots.includes(hour)
            if (dragMode === 'add' && !isSelected) {
                toggleSlot(hour, true)
            } else if (dragMode === 'remove' && isSelected) {
                toggleSlot(hour, false)
            }
        }
    }

    const handleMouseUp = () => {
        setIsDragging(false)
        setDragMode(null)
    }

    useEffect(() => {
        document.addEventListener('mouseup', handleMouseUp)
        return () => document.removeEventListener('mouseup', handleMouseUp)
    }, [])

    const toggleSlot = (hour, add) => {
        setSelectedSlots((prev) => {
            if (add) {
                return [...prev, hour].sort((a, b) => a - b)
            } else {
                return prev.filter((h) => h !== hour)
            }
        })
    }

    const handleSave = () => {
        onSlotsChange(date, selectedSlots)
    }

    const hasChanges = JSON.stringify(selectedSlots.sort()) !== JSON.stringify(currentSlots.sort())

    return (
        <div className="time-slot-selector">
            <div className="selector-header">
                <h3>
                    <Clock size={20} />
                    Mark Your Availability
                </h3>
                <p>Click and drag to select hours when you're available</p>
            </div>

            <div className="timezone-badge">
                Your timezone: {userTimezone}
            </div>

            <div className="time-grid">
                {hours.map((hour) => {
                    const isSelected = selectedSlots.includes(hour)
                    return (
                        <div
                            key={hour}
                            className={`time-slot ${isSelected ? 'selected' : ''}`}
                            onMouseDown={() => handleSlotMouseDown(hour)}
                            onMouseEnter={() => handleSlotMouseEnter(hour)}
                        >
                            <span className="hour-label">{formatHour(hour)}</span>
                            <div className="slot-indicator">
                                {isSelected && <div className="check-mark">✓</div>}
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="selector-footer">
                <div className="selection-summary">
                    {selectedSlots.length} {selectedSlots.length === 1 ? 'hour' : 'hours'} selected
                </div>
                <button
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={!hasChanges || loading}
                >
                    <Save size={16} />
                    {loading ? 'Saving...' : 'Save Availability'}
                </button>
            </div>
        </div>
    )
}

export default TimeSlotSelector
