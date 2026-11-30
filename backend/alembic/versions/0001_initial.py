"""Initial SKYVANTA schema.

Revision ID: 0001_initial
Revises:
Create Date: 2026-11-27
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = '0001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'users',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('email', sa.String(length=320), nullable=False),
        sa.Column('hashed_password', sa.Text(), nullable=False),
        sa.Column('full_name', sa.String(length=160), nullable=True),
        sa.Column('is_verified', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('verification_hash', sa.String(length=128), nullable=True),
        sa.Column('reset_hash', sa.String(length=128), nullable=True),
        sa.Column('reset_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=True)
    op.create_index('ix_users_created_at', 'users', ['created_at'])

    op.create_table(
        'user_preferences',
        sa.Column('user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('temperature_unit', sa.String(length=12), nullable=False, server_default='celsius'),
        sa.Column('wind_unit', sa.String(length=8), nullable=False, server_default='kmh'),
        sa.Column('pressure_unit', sa.String(length=8), nullable=False, server_default='hpa'),
        sa.Column('precipitation_unit', sa.String(length=8), nullable=False, server_default='mm'),
        sa.Column('theme', sa.String(length=12), nullable=False, server_default='dark'),
        sa.Column('notifications_enabled', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('alert_email', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        'alert_preferences',
        sa.Column('user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('high_uv', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('heavy_rain', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('strong_wind', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('poor_air', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('high_temperature', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('low_temperature', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('thunderstorm', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('rain_threshold_mm', sa.Float(), nullable=False, server_default='5.0'),
        sa.Column('wind_threshold_kmh', sa.Float(), nullable=False, server_default='50.0'),
        sa.Column('heat_threshold_c', sa.Float(), nullable=False, server_default='35.0'),
        sa.Column('cold_threshold_c', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('uv_threshold', sa.Float(), nullable=False, server_default='6.0'),
        sa.Column('aqi_threshold', sa.Float(), nullable=False, server_default='60.0'),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        'saved_locations',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('country', sa.String(length=120), nullable=False, server_default=''),
        sa.Column('admin1', sa.String(length=160), nullable=True),
        sa.Column('latitude', sa.Float(), nullable=False),
        sa.Column('longitude', sa.Float(), nullable=False),
        sa.Column('timezone', sa.String(length=80), nullable=True),
        sa.Column('is_favorite', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('is_default', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_saved_locations_user_created', 'saved_locations', ['user_id', 'created_at'])
    op.create_index('ix_saved_locations_user_favorite', 'saved_locations', ['user_id', 'is_favorite'])

    op.create_table(
        'search_history',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('query', sa.String(length=240), nullable=False, server_default=''),
        sa.Column('location_name', sa.String(length=240), nullable=False),
        sa.Column('latitude', sa.Float(), nullable=False),
        sa.Column('longitude', sa.Float(), nullable=False),
        sa.Column('searched_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_search_history_user_time', 'search_history', ['user_id', 'searched_at'])

    op.create_table(
        'notifications',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('title', sa.String(length=240), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('severity', sa.String(length=20), nullable=False, server_default='info'),
        sa.Column('source_type', sa.String(length=20), nullable=False, server_default='derived'),
        sa.Column('is_read', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_notifications_user_created', 'notifications', ['user_id', 'created_at'])

    op.create_table(
        'ai_conversations',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('title', sa.String(length=240), nullable=False, server_default='Weather conversation'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_ai_conversations_user_created', 'ai_conversations', ['user_id', 'created_at'])

    op.create_table(
        'ai_messages',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('conversation_id', sa.String(length=36), sa.ForeignKey('ai_conversations.id', ondelete='CASCADE'), nullable=False),
        sa.Column('role', sa.String(length=16), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_ai_messages_conversation', 'ai_messages', ['conversation_id'])


def downgrade() -> None:
    op.drop_index('ix_ai_messages_conversation', table_name='ai_messages')
    op.drop_table('ai_messages')
    op.drop_index('ix_ai_conversations_user_created', table_name='ai_conversations')
    op.drop_table('ai_conversations')
    op.drop_index('ix_notifications_user_created', table_name='notifications')
    op.drop_table('notifications')
    op.drop_index('ix_search_history_user_time', table_name='search_history')
    op.drop_table('search_history')
    op.drop_index('ix_saved_locations_user_favorite', table_name='saved_locations')
    op.drop_index('ix_saved_locations_user_created', table_name='saved_locations')
    op.drop_table('saved_locations')
    op.drop_table('alert_preferences')
    op.drop_table('user_preferences')
    op.drop_index('ix_users_created_at', table_name='users')
    op.drop_index('ix_users_email', table_name='users')
    op.drop_table('users')
