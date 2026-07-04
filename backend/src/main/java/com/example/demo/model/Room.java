package com.example.demo.model;

import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "rooms")
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Room number cannot be empty")
    @Size(min = 2, max = 20, message = "Room number must be between 2 and 20 characters")
    @Column(nullable = false, unique = true)
    private String roomNumber;

    @NotNull(message = "Capacity is required")
    @Min(value = 1, message = "Capacity must be at least 1")
    @Column(nullable = false)
    private Integer capacity;

    @Column(nullable = false)
    private boolean underMaintenance = false;

    // ✅ NEW — EAGER fetch is deliberate: with the default LAZY, Jackson would
    // throw a LazyInitializationException serializing this to JSON after the
    // Hibernate session closes (a classic gotcha with @ElementCollection).
    @ElementCollection(targetClass = Amenity.class, fetch = FetchType.EAGER)
    @CollectionTable(name = "room_amenities", joinColumns = @JoinColumn(name = "room_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "amenity")
    private Set<Amenity> amenities = new HashSet<>();

    public Room() {}

    public Room(String roomNumber, Integer capacity) {
        this.roomNumber = roomNumber;
        this.capacity   = capacity;
    }

    public Long getId()                    { return id; }

    public String getRoomNumber()          { return roomNumber; }
    public void setRoomNumber(String r)    { this.roomNumber = r; }

    public Integer getCapacity()           { return capacity; }
    public void setCapacity(Integer c)     { this.capacity = c; }
    public void setCapacity(int c)         { this.capacity = c; }

    public boolean isUnderMaintenance()             { return underMaintenance; }
    public void setUnderMaintenance(boolean b)      { this.underMaintenance = b; }

    public Set<Amenity> getAmenities()              { return amenities; }
    public void setAmenities(Set<Amenity> amenities) { this.amenities = amenities; }
}