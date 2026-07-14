import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Users, User, MapPin, Search } from 'lucide-react';
import { setSelectedHcp } from '../redux/hcpSlice';

export default function HcpDirectory() {
  const dispatch = useDispatch();
  const hcps = useSelector((state) => state.hcp.list);
  const selectedHcp = useSelector((state) => state.hcp.selectedHcp);
  
  const [activeSpecialty, setActiveSpecialty] = useState('All');
  const [searchVal, setSearchVal] = useState('');

  const specialties = ['All', 'Cardiology', 'Oncology', 'Endocrinology', 'Pediatrics', 'Neurology', 'Gastroenterology', 'Dermatology', 'Pulmonology'];

  // Filter list
  const filteredHcps = hcps.filter((hcp) => {
    const matchesSearch = 
      hcp.name.toLowerCase().includes(searchVal.toLowerCase()) ||
      hcp.hospital.toLowerCase().includes(searchVal.toLowerCase()) ||
      hcp.specialty.toLowerCase().includes(searchVal.toLowerCase());
      
    const matchesSpecialty = activeSpecialty === 'All' || hcp.specialty === activeSpecialty;
    
    return matchesSearch && matchesSpecialty;
  });

  return (
    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', height: '100%', minHeight: '500px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px', marginBottom: '4px' }}>
        <Users size={18} style={{ color: 'var(--accent-primary)' }} />
        <h3 style={{ fontSize: '15px', fontWeight: 600 }}>HCP Directory</h3>
        <span style={{ fontSize: '11px', background: 'var(--panel-border)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '10px', marginLeft: 'auto' }}>
          {filteredHcps.length}
        </span>
      </div>

      {/* Local Search */}
      <div style={{ position: 'relative' }}>
        <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder="Search directory..."
          value={searchVal}
          onChange={(e) => setSearchVal(e.target.value)}
          className="form-input"
          style={{ paddingLeft: '34px', height: '36px', borderRadius: '20px', fontSize: '12px', background: 'var(--input-bg)' }}
        />
      </div>

      {/* Specialty Badges Scrollbar */}
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '6px', whiteSpace: 'nowrap' }}>
        {specialties.map((s) => (
          <button
            key={s}
            onClick={() => setActiveSpecialty(s)}
            style={{
              border: 'none',
              background: activeSpecialty === s ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.03)',
              color: activeSpecialty === s ? 'white' : 'var(--text-secondary)',
              fontSize: '11px',
              fontWeight: 500,
              padding: '4px 10px',
              borderRadius: '20px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              flexShrink: 0
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* List items */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '2px', maxHeight: '550px' }}>
        {filteredHcps.map((hcp) => {
          const isSelected = selectedHcp && selectedHcp.id === hcp.id;
          return (
            <div
              key={hcp.id}
              onClick={() => dispatch(setSelectedHcp(hcp))}
              className={`glass-panel ${isSelected ? 'selected' : 'glass-panel-hover'}`}
              style={{
                padding: '12px',
                cursor: 'pointer',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: isSelected ? 'var(--accent-primary)' : 'var(--panel-border)',
                background: isSelected ? 'rgba(99, 102, 241, 0.05)' : 'rgba(255, 255, 255, 0.015)',
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start'
              }}
            >
              <div style={{
                background: isSelected ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.04)',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isSelected ? 'white' : 'var(--text-secondary)',
                flexShrink: 0
              }}>
                <User size={14} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {hcp.name}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--accent-secondary)', fontWeight: 550 }}>
                  {hcp.specialty}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  <MapPin size={10} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {hcp.hospital}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        {filteredHcps.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', marginTop: '24px' }}>
            No healthcare professionals found.
          </div>
        )}
      </div>
    </div>
  );
}
