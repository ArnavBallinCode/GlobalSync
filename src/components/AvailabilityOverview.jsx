import React, { useMemo } from 'react'
import { Users, TrendingUp } from 'lucide-react'
import './AvailabilityOverview.css'

function AvailabilityOverview({ date, users, availabilities }) {
    const hours = Array.from({ length: 24 }, (_, i) => i)

    const formatHour = (hour) => {
        if (hour === 0) return '12 AM'
        if (hour < 12) return `${hour} AM`
        if (hour === 12) return '12 PM'
        return `${hour - 12} PM`
    }

    const overlapData = useMemo(() => {
        const data = hours.map((hour) => {
            const availableUsers = users.filter((user) => {
                const userSlots = availabilities[user.id]?.[date] || []
                return userSlots.includes(hour)
            })
            return {
                hour,
                count: availableUsers.length,
                users: availableUsers,
                percentage: users.length > 0 ? (availableUsers.length / users.length) * 100 : 0
            }
        })
        return data
    }, [users, availabilities, hours, date])

    const bestSlots = useMemo(() => {
        return overlapData
            .filter((slot) => slot.count >= 2)
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)
    }, [overlapData])

    const getColorIntensity = (percentage) => {
        if (percentage === 0) return '#f0f0f0'
        if (percentage < 25) return '#ffc9c9'
        if (percentage < 50) return '#ffb3b3'
        if (percentage < 75) return '#a8e6cf'
        return '#4caf50'
    }

    if (users.length === 0) {
        return (
            <div className="availability-overview">
                <div className="overview-header">
                    <h3>
                        <Users size={20} />
                        Availability Overview
                    </h3>
                </div>
                <div className="empty-state">
                    <p>No availability data yet. Be the first to mark your schedule!</p>
                </div>
            </div>
        )
    }

    return (
        <div className="availability-overview">
            <div className="overview-header">
                <h3>
                    <Users size={20} />
                    Availability Overview
                </h3>
                <p>See when everyone is available</p>
            </div>

            {bestSlots.length > 0 && (
                <div className="best-slots">
                    <h4>
                        <TrendingUp size={18} />
                        Best Meeting Times
                    </h4>
                    <div className="best-slots-list">
                        {bestSlots.map((slot) => (
                            <div key={slot.hour} className="best-slot-item">
                                <div className="best-slot-time">{formatHour(slot.hour)}</div>
                                <div className="best-slot-bar">
                                    <div
                                        className="best-slot-fill"
                                        style={{ width: `${slot.percentage}%` }}
                                    />
                                </div>
                                <div className="best-slot-count">
                                    {slot.count}/{users.length} available
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="heatmap-container">
                <h4>24-Hour Heatmap</h4>
                <div className="heatmap">
                    {overlapData.map((slot) => (
                        <div
                            key={slot.hour}
                            className="heatmap-cell"
                            style={{ backgroundColor: getColorIntensity(slot.percentage) }}
                            title={`${formatHour(slot.hour)}: ${slot.count}/${users.length} available`}
                        >
                            <div className="heatmap-hour">{slot.hour}</div>
                            <div className="heatmap-count">{slot.count}</div>
                        </div>
                    ))}
                </div>
                <div className="heatmap-legend">
                    <span>Less available</span>
                    <div className="legend-gradient" />
                    <span>More available</span>
                </div>
            </div>

            <div className="user-schedules">
                <h4>Individual Schedules</h4>
                {users.map((user) => {
                    const userSlots = availabilities[user.id]?.[date] || []
                    return (
                        <div key={user.id} className="user-schedule-row">
                            <div className="user-schedule-info">
                                <span className="user-schedule-name">{user.name}</span>
                                <span className="user-schedule-timezone">{user.timezone}</span>
                            </div>
                            <div className="user-schedule-timeline">
                                {hours.map((hour) => {
                                    const isAvailable = userSlots.includes(hour)
                                    return (
                                        <div
                                            key={hour}
                                            className={`timeline-cell ${isAvailable ? 'available' : ''}`}
                                            title={`${formatHour(hour)}: ${isAvailable ? 'Available' : 'Unavailable'}`}
                                        />
                                    )
                                })}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export default AvailabilityOverview
