<template>
	<view class="main-page">
		<!-- Animated orbs -->
		<view class="orb orb-1"></view>
		<view class="orb orb-2"></view>
		<view class="orb orb-3"></view>

		<!-- Toast -->
		<view class="toast" :class="{ show: toastVisible }">
			<text>{{ toastMsg }}</text>
		</view>

		<!-- ===== HEADER (home) ===== -->
		<view class="header" v-if="currentView === 'home'">
			<view>
				<view class="header-club-row">
					<text class="header-title">{{ club ? club.name : '社团名称' }}</text>
					<picker class="club-switcher" :range="clubPickerNames" @change="onClubChange">
						<text class="club-switcher-icon">▼</text>
					</picker>
				</view>
				<view class="header-meta">
					<text class="header-role">{{ currentRole || '' }}</text>
					<text class="header-dot">·</text>
					<text class="header-balance">预算剩余 ¥{{ budgetRemaining }}</text>
				</view>
			</view>
			<view class="header-avatar" @click="switchMainView('my')">
				<text>{{ user ? (user.displayName || user.username).charAt(0).toUpperCase() : 'U' }}</text>
			</view>
		</view>

		<!-- Header: transactions -->
		<view class="header header-slim" v-if="currentView === 'transactions'">
			<text class="header-title">流水明细</text>
			<view class="header-avatar" @click="switchMainView('my')">
				<text>{{ user ? (user.displayName || user.username).charAt(0).toUpperCase() : 'U' }}</text>
			</view>
		</view>

		<!-- Header: my -->
		<view class="header header-slim" v-if="currentView === 'my'">
			<text class="header-title">个人中心</text>
		</view>

		<!-- Sub-view headers -->
		<view class="header header-slim" v-if="currentView === 'members'">
			<text class="header-title">成员管理</text>
			<text class="header-back" @click="goBack">返回</text>
		</view>
		<view class="header header-slim" v-if="currentView === 'logs'">
			<text class="header-title">操作日志</text>
			<text class="header-back" @click="goBack">返回</text>
		</view>
		<view class="header header-slim" v-if="currentView === 'messages'">
			<text class="header-title">消息中心</text>
			<text class="header-back" @click="goBack">返回</text>
		</view>
		<view class="header header-slim" v-if="currentView === 'settings'">
			<text class="header-title">社团设置</text>
			<text class="header-back" @click="goBack">返回</text>
		</view>
		<view class="header header-slim" v-if="currentView === 'roleinfo'">
			<text class="header-title">角色权限说明</text>
			<text class="header-back" @click="goBack">返回</text>
		</view>

		<!-- ===== CONTENT ===== -->
		<scroll-view class="scroll-content" scroll-y :scroll-into-view="scrollInto" @scrolltolower="onScrollToLower">

			<!-- ===== HOME ===== -->
			<view v-if="currentTab === 'home' && currentView === 'home'">
				<!-- Balance card -->
				<view class="balance-card" style="--d: 0">
					<view class="balance-glow"></view>
					<view class="balance-top">
						<text class="balance-label">预算剩余</text>
						<view class="balance-period">本月</view>
					</view>
					<text class="balance-amount">¥{{ budgetRemaining }}</text>
					<view class="balance-row">
						<view class="balance-item">
							<text class="bi-label">月预算</text>
							<text class="bi-value budget">¥{{ club ? club.budget : 0 }}</text>
						</view>
						<view class="balance-divider"></view>
						<view class="balance-item">
							<text class="bi-label">已使用</text>
							<text class="bi-value expense">-¥{{ monthlyExpense }}</text>
						</view>
						</view>
						<view class="budget-section">
							<view class="budget-text">
								<text>预算进度</text>
								<text>¥{{ monthlyExpense }} / ¥{{ club ? club.budget : 0 }}</text>
							</view>
							<view class="progress-bar">
								<view class="progress-fill" :class="{ danger: budgetPct >= 80 }" :style="{ width: budgetPct + '%' }"></view>
							</view>
						</view>
				</view>

				<!-- Chart -->
				<view class="glass-card" style="--d: 1">
					<text class="glass-card-title">支出分类</text>
					<view class="chart-container" v-if="chartData.length > 0">
						<canvas canvas-id="pieChart" class="pie-canvas"></canvas>
						<view class="chart-legend">
							<view class="legend-item" v-for="(d, i) in chartData.slice(0, 3)" :key="i">
								<view class="legend-dot" :style="{ background: ['#06d6a0', '#f59e0b', '#ef4444', '#8b5cf6', '#3b82f6', '#ec4899', '#14b8a6'][i] }"></view>
								<text class="legend-label">{{ d.label }}</text>
								<text class="legend-value">{{ (d.value / chartData.reduce((s, x) => s + x.value, 0) * 100).toFixed(0) }}%</text>
							</view>
						</view>
					</view>
					<view v-else class="empty-simple">暂无支出数据</view>
				</view>

				<!-- Recent transactions -->
				<view class="glass-card" style="--d: 2">
					<view class="glass-card-title-row">
						<text class="glass-card-title">近期流水</text>
						<text class="card-link" @click="switchTab('transactions')">查看全部 →</text>
					</view>
					<view v-if="recentTxs.length > 0">
						<view class="tx-item" v-for="(t, i) in recentTxs" :key="t.id" :style="'--i: ' + i">
							<view class="tx-icon" :class="t.type">
								<text>{{ t.type === 'expense' ? '↑' : '↓' }}</text>
							</view>
							<view class="tx-info">
								<view class="tx-category">{{ t.category }}</view>
								<view class="tx-desc">{{ t.description || '无备注' }} · {{ t.operatorName }}</view>
							</view>
							<view class="tx-right">
								<view class="tx-amount" :class="t.type">
									<text>{{ t.type === 'expense' ? '-' : '+' }}¥{{ t.amount.toFixed(2) }}</text>
								</view>
								<view class="tx-status-row">
									<text class="tx-date">{{ t.date }}</text>
									<text class="tx-status-badge" :class="'status-' + t.status">{{ statusLabel(t.status) }}</text>
								</view>
							</view>
						</view>
					</view>
					<view v-else class="empty-simple">暂无记录</view>
				</view>
			</view>

			<!-- ===== TRANSACTIONS ===== -->
			<view v-if="currentTab === 'transactions' && currentView === 'transactions'">
				<!-- Filters -->
				<view class="filter-row" style="--d: 0">
					<view class="filter-tab" :class="{ active: txFilter === 'all' }" @click="setTxFilter('all')">全部</view>
					<view class="filter-tab" :class="{ active: txFilter === 'pending' }" @click="setTxFilter('pending')">
						待审批<text v-if="pendingTxs.length > 0" class="filter-count">{{ pendingTxs.length }}</text>
					</view>
					<view class="filter-tab" :class="{ active: txFilter === 'approved' }" @click="setTxFilter('approved')">已通过</view>
					<view class="filter-tab" :class="{ active: txFilter === 'expense' }" @click="setTxFilter('expense')">支出</view>
				</view>
				<!-- Stats -->
				<view class="stats-row" style="--d: 1">
					<view class="stat-box">
						<text class="stat-label">月预算</text>
						<text class="stat-value budget">¥{{ club ? club.budget : 0 }}</text>
					</view>
					<view class="stat-box">
						<text class="stat-label">总支出</text>
						<text class="stat-value expense">¥{{ statExpense }}</text>
					</view>
				</view>

				<!-- Pending review actions (社长 only) -->
				<view v-if="txFilter === 'pending' && isLeader && pendingTxs.length > 0" class="pending-section" style="--d: 2">
					<view class="pending-tx-item" v-for="(t, i) in pendingTxs" :key="t.id" :style="'--i: ' + i">
						<view class="tx-icon expense">
							<text>↑</text>
						</view>
						<view class="tx-info">
							<view class="tx-category">{{ t.category }}</view>
							<view class="tx-desc">{{ t.description || '无备注' }} · {{ t.operatorName }} · {{ t.date }}</view>
						</view>
						<view class="tx-amount expense">
							<text>-¥{{ t.amount.toFixed(2) }}</text>
						</view>
						<view class="pending-actions">
							<view class="btn-tiny success" @click="approveTx(t.id)">批准</view>
							<view class="btn-tiny danger" @click="openRejectModal(t.id)">拒绝</view>
						</view>
					</view>
				</view>

				<!-- List -->
				<view v-if="listTxs.length > 0" style="--d: 3">
					<view class="tx-item" v-for="(t, i) in listTxs" :key="t.id" :style="'--i: ' + i" @click="canEditTx(t) ? openTxModal(t.id) : null">
						<view class="tx-icon" :class="t.type === 'reversal' ? 'reversal' : t.type">
							<text>{{ t.type === 'expense' ? '↑' : t.type === 'reversal' ? '↩' : '↓' }}</text>
						</view>
						<view class="tx-info">
							<view class="tx-category">{{ t.category }}</view>
							<view class="tx-desc">
								{{ t.description || '无备注' }} · {{ t.operatorName }}
								<text v-if="t.reversalOf" class="tx-tag-reversal">冲销</text>
							</view>
						</view>
						<view class="tx-right">
							<view class="tx-amount" :class="t.type">
								<text>{{ t.type === 'expense' ? '-' : '+' }}¥{{ t.amount.toFixed(2) }}</text>
							</view>
							<view class="tx-status-row">
								<text class="tx-date">{{ t.date }}</text>
								<text class="tx-status-badge" :class="'status-' + t.status">{{ statusLabel(t.status) }}</text>
							</view>
						</view>
						<view v-if="canReversal(t)" class="tx-reversal-btn" @click.stop="reverseTx(t.id)">
							<text>冲销</text>
						</view>
					</view>
				</view>
				<view v-else class="empty-state">
					<text class="empty-icon">📋</text>
					<text>{{ txFilter === 'pending' ? '暂无待审批申请' : '暂无记录' }}</text>
				</view>
			</view>

			<!-- ===== MY TAB ===== -->
			<view v-if="currentTab === 'my' && currentView === 'my'">
				<!-- Profile -->
				<view class="profile-card" style="--d: 0">
					<view class="profile-avatar">
						<text>{{ user ? (user.displayName || user.username).charAt(0).toUpperCase() : 'U' }}</text>
					</view>
					<view class="profile-info">
						<text class="profile-name">{{ user ? (user.displayName || user.username) : '' }}</text>
							<text class="profile-username">@{{ user ? user.username : "" }}</text>
						<view>
							<text class="role-badge" :class="isLeader ? 'leader' : 'member'">{{ currentRole || '' }}</text>
						</view>
						<text class="profile-club" v-if="club">当前社团：{{ club.name }}</text>
					</view>
				</view>
				<!-- Menu -->
				<view class="glass-card" style="--d: 1">
					<view class="menu-list">
						<view class="menu-item" @click="switchMainView('members')" v-if="isLeader">
							<text class="menu-icon">👥</text>
							<view class="menu-body">
								<text class="menu-text">成员管理</text>
								<text class="menu-desc">管理社团成员与入社申请</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="switchMainView('logs')" v-if="isLeader">
							<text class="menu-icon">📋</text>
							<view class="menu-body">
								<text class="menu-text">操作日志</text>
								<text class="menu-desc">查看所有操作记录</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="switchMainView('messages')">
							<text class="menu-icon">🔔</text>
							<view class="menu-body">
								<view class="menu-text-row">
									<text class="menu-text">消息中心</text>
									<text v-if="unreadCount > 0" class="msg-badge">{{ unreadCount }}</text>
								</view>
								<text class="menu-desc">查看系统通知与申请状态</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="openDisplayNameEditor">
							<text class="menu-icon">✏️</text>
							<view class="menu-body">
								<text class="menu-text">修改显示名</text>
								<text class="menu-desc">设置其他人看到的名称</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="goToClubPage">
							<text class="menu-icon">🏛</text>
							<view class="menu-body">
								<text class="menu-text">社团管理</text>
								<text class="menu-desc">加入新社团或创建社团</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="exportData" v-if="isLeader">
							<text class="menu-icon">📥</text>
							<view class="menu-body">
								<text class="menu-text">数据导出</text>
								<text class="menu-desc">导出社团账目数据</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="switchMainView('settings')" v-if="isLeader">
							<text class="menu-icon">⚙</text>
							<view class="menu-body">
								<text class="menu-text">社团设置</text>
								<text class="menu-desc">修改社团信息与预算</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="switchMainView('roleinfo')">
							<text class="menu-icon">🛡</text>
							<view class="menu-body">
								<text class="menu-text">角色权限说明</text>
								<text class="menu-desc">了解社长与社员权限区别</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item" @click="confirmLeaveClub" v-if="canLeaveClub">
							<text class="menu-icon">🚪</text>
							<view class="menu-body">
								<text class="menu-text leave-text">退出社团</text>
								<text class="menu-desc">退出当前社团并自动撤回待审批申请</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
						<view class="menu-item menu-logout" @click="handleLogout">
							<text class="menu-icon">🔄</text>
							<view class="menu-body">
								<text class="menu-text">切换账号</text>
							</view>
							<text class="menu-arrow">›</text>
						</view>
					</view>
				</view>
			</view>

			<!-- ===== MEMBERS ===== -->
			<view v-if="currentView === 'members'">
				<view class="filter-row" style="--d: 0">
					<view class="filter-tab" :class="{ active: memberTab === 'list' }" @click="memberTab = 'list'; renderMembers()">成员列表</view>
					<view class="filter-tab" :class="{ active: memberTab === 'requests' }" @click="memberTab = 'requests'; renderRequests()">入社申请</view>
				</view>
				<view v-if="memberTab === 'list'">
					<view v-if="members.length > 0">
						<view class="member-item" v-for="(m, i) in members" :key="m.id" :style="'--i: ' + i">
							<view class="member-avatar" :style="{ background: avatarColors[i % avatarColors.length] }">
								<text>{{ m.username.charAt(0).toUpperCase() }}</text>
							</view>
							<view class="member-info">
								<view class="member-name-row">
									<text class="member-name">{{ m.username }}</text>
									<text class="role-badge" :class="m.clubRole === '社长' ? 'leader' : 'member'">{{ m.clubRole }}</text>
								</view>
							</view>
							<view v-if="isLeader && m.id !== user.id && m.clubRole !== '社长'">
								<view class="btn-tiny danger" @click="removeMember(m.id)">移除</view>
							</view>
						</view>
					</view>
					<view v-else class="empty-state">
						<text class="empty-icon">👥</text>
						<text>暂无成员</text>
					</view>
				</view>
				<view v-if="memberTab === 'requests'">
					<view v-if="requestsList.length > 0">
						<view class="request-item" v-for="(r, i) in requestsList" :key="r.id" :style="'--i: ' + i">
							<view class="request-icon">
								<text>👤</text>
							</view>
							<view class="request-info">
								<text class="request-name">{{ r.userName }}</text>
								<text class="request-reason">{{ r.reason || '申请加入社团' }}</text>
							</view>
							<view class="request-actions">
								<view class="btn-tiny success" @click="approveRequest(r.id)">批准</view>
								<view class="btn-tiny danger" @click="rejectRequest(r.id)">拒绝</view>
							</view>
						</view>
					</view>
					<view v-else class="empty-state">
						<text class="empty-icon">👤</text>
						<text>暂无申请</text>
					</view>
				</view>
			</view>

			<!-- ===== LOGS ===== -->
			<view v-if="currentView === 'logs'">
				<view v-if="logsList.length > 0">
					<view class="log-item" v-for="(l, i) in logsList" :key="l.id" :style="'--i: ' + i">
						<view class="log-top">
							<text class="log-action">{{ l.action }}</text>
							<text class="log-target">{{ l.target }}</text>
						</view>
						<view class="log-bottom">
							<text>{{ l.operatorName }}</text>
							<text class="log-dot">·</text>
							<text>{{ l.timestamp }}</text>
						</view>
					</view>
				</view>
				<view v-else class="empty-state">
					<text class="empty-icon">📋</text>
					<text>暂无日志</text>
				</view>
			</view>

			<!-- ===== MESSAGES ===== -->
			<view v-if="currentView === 'messages'">
				<view v-if="messagesList.length > 0">
					<view class="msg-item" :class="{ unread: !m.isRead }" v-for="(m, i) in messagesList" :key="m.id" :style="'--i: ' + i" @click="markMsgRead(m.id)">
						<view class="msg-dot" v-if="!m.isRead"></view>
						<view class="msg-body">
							<view class="msg-title">{{ m.title }}</view>
							<view class="msg-preview">{{ m.content }}</view>
							<text class="msg-time">{{ m.timestamp }}</text>
						</view>
					</view>
				</view>
				<view v-else class="empty-state">
					<text class="empty-icon">🔔</text>
					<text>暂无消息</text>
				</view>
			</view>

			<!-- ===== SETTINGS ===== -->
			<view v-if="currentView === 'settings'">
				<view class="glass-card" style="--d: 0">
					<view class="form-group">
						<label class="form-label">社团名称</label>
						<view class="input-wrap">
							<input class="form-input" type="text" v-model="settingsClubName" />
						</view>
					</view>
					<view class="form-group">
						<label class="form-label">月预算</label>
						<view class="input-wrap">
							<input class="form-input" type="number" v-model="settingsBudget" />
						</view>
					</view>
					<view class="form-group">
						<label class="form-label">邀请码</label>
						<view class="invite-row">
							<input class="form-input" type="text" :value="settingsInviteCode" disabled />
							<view class="btn-sm" @click="regenerateInviteCode">重新生成</view>
						</view>
					</view>
					<button class="btn btn-primary" @click="saveSettings">保存设置</button>
				</view>
			</view>

			<!-- ===== ROLE INFO ===== -->
			<view v-if="currentView === 'roleinfo'">
				<view class="glass-card" style="--d: 0">
					<view class="role-section">
						<text class="role-title">
							<text class="role-badge leader" style="margin-left:0">社长</text> 权限
						</text>
					</view>
					<view class="role-list">
						<text class="role-perm">查看社团全部流水和数据统计</text>
						<text class="role-perm">添加记账记录（直接入账）</text>
						<text class="role-perm">审批经费申请（批准/拒绝）</text>
						<text class="role-perm">冲销已批准的记账记录</text>
						<text class="role-perm">管理成员（移除成员）</text>
						<text class="role-perm">审批入社申请</text>
						<text class="role-perm">生成邀请码</text>
						<text class="role-perm">查看操作日志</text>
						<text class="role-perm">导出社团数据（CSV）</text>
						<text class="role-perm">修改社团设置</text>
						<text class="role-perm">接收预算预警通知</text>
					</view>
				</view>
				<view class="glass-card" style="--d: 1">
					<view class="role-section">
						<text class="role-title">
							<text class="role-badge member" style="margin-left:0">普通社员</text> 权限
						</text>
					</view>
					<view class="role-list">
						<text class="role-perm">查看社团流水和数据统计</text>
						<text class="role-perm">提交经费申请（需社长审批）</text>
						<text class="role-perm">加入/退出社团</text>
						<text class="role-perm">接收系统通知</text>
					</view>
				</view>
			</view>

		</scroll-view>

		<!-- ===== TAB BAR ===== -->
		<view class="tab-bar" v-if="isMainView">
			<view class="tab-item" :class="{ active: currentTab === 'home' }" @click="switchTab('home')">
				<view class="tab-icon-wrap">
					<text class="tab-icon">🏠</text>
				</view>
				<text class="tab-label">首页</text>
			</view>
			<view class="tab-item" :class="{ active: currentTab === 'transactions' }" @click="switchTab('transactions')">
				<view class="tab-icon-wrap">
					<text class="tab-icon">📋</text>
				</view>
				<text class="tab-label">流水</text>
			</view>
			<view class="tab-item" :class="{ active: currentTab === 'my' }" @click="switchTab('my')">
				<view class="tab-icon-wrap">
					<text class="tab-icon">👤</text>
				</view>
				<text class="tab-label">我的</text>
			</view>
		</view>

		<!-- ===== FAB ===== -->
		<view class="fab" v-if="isMainView && (currentTab === 'home' || currentTab === 'transactions')" @click="openTxModal(null)">
			<text class="fab-icon">＋</text>
		</view>

		<!-- ===== TRANSACTION MODAL ===== -->
		<view class="modal-overlay" :class="{ active: showTxModal }" @click="closeTxModal">
			<view class="modal" @click.stop>
				<view class="modal-handle"></view>
				<text class="modal-title">{{ editingTxId ? '编辑记账' : (isLeader ? '添加记账' : '提交经费申请') }}</text>
				<view class="form-group">
					<label class="form-label">金额</label>
					<view class="input-wrap">
						<input class="form-input" type="number" v-model="txForm.amount" placeholder="输入金额" />
					</view>
				</view>
				<view class="form-row">
					<view class="form-group" style="flex:1" v-if="isLeader">
						<label class="form-label">类型</label>
						<picker class="picker" :value="txForm.typeIndex" :range="txTypeOptions" @change="onTxTypeChange">
							<view class="picker-value">{{ txTypeOptions[txForm.typeIndex] }}</view>
						</picker>
					</view>
					<view class="form-group" style="flex:1">
						<label class="form-label">分类</label>
						<picker class="picker" :value="txForm.categoryIndex" :range="categoryOptions" @change="onCategoryChange">
							<view class="picker-value">{{ categoryOptions[txForm.categoryIndex] }}</view>
						</picker>
					</view>
				</view>
				<view class="form-group">
					<label class="form-label">备注</label>
					<view class="input-wrap">
						<input class="form-input" type="text" v-model="txForm.desc" placeholder="备注信息" />
					</view>
				</view>
				<view class="form-row">
					<view class="form-group" style="flex:1">
						<label class="form-label">日期</label>
						<picker class="picker" mode="date" :value="txForm.date" @change="onDateChange">
							<view class="picker-value">{{ txForm.date }}</view>
						</picker>
					</view>
				</view>
				<view class="modal-actions">
					<view class="btn btn-ghost" @click="closeTxModal">取消</view>
					<view class="btn btn-primary" style="flex:1" @click="saveTx">{{ isLeader ? (editingTxId ? '更新' : '直接入账') : '提交申请' }}</view>
				</view>
			</view>
		</view>

		<!-- ===== REJECT REASON MODAL ===== -->
		<view class="modal-overlay" :class="{ active: showRejectModal }" @click="closeRejectModal">
			<view class="modal" @click.stop>
				<view class="modal-handle"></view>
				<text class="modal-title">拒绝原因</text>
				<view class="form-group">
					<label class="form-label">请输入拒绝原因（选填）</label>
					<view class="input-wrap">
						<input class="form-input" type="text" v-model="rejectReason" placeholder="拒绝原因" />
					</view>
				</view>
				<view class="modal-actions">
					<view class="btn btn-ghost" @click="closeRejectModal">取消</view>
					<view class="btn btn-danger" style="flex:1" @click="doReject">确认拒绝</view>
				</view>
			</view>
		</view>

		<!-- ===== CONFIRM MODAL ===== -->
		<view class="modal-overlay" :class="{ active: showConfirmModal }" @click="closeConfirm">
			<view class="modal" @click.stop>
				<view class="modal-handle"></view>
				<text class="modal-title">{{ confirmTitle }}</text>
				<text class="confirm-text">{{ confirmText }}</text>
				<view class="modal-actions">
					<view class="btn btn-ghost" @click="closeConfirm">取消</view>
					<view class="btn btn-danger" style="flex:1" @click="doConfirm">确定</view>
				</view>
			</view>
		</view>
		<!-- ===== DISPLAY NAME MODAL ===== -->
		<view class="modal-overlay" :class="{ active: showDisplayNameModal }" @click="closeDisplayNameEditor">
			<view class="modal" @click.stop>
				<view class="modal-handle"></view>
				<text class="modal-title">修改显示名</text>
				<view class="form-group">
					<label class="form-label">输入显示名称</label>
					<view class="input-wrap">
						<input class="form-input" type="text" v-model="displayNameEditValue" placeholder="输入显示名称" />
					</view>
				</view>
				<view class="modal-actions">
					<view class="btn btn-ghost" @click="closeDisplayNameEditor">取消</view>
					<view class="btn btn-primary" @click="saveDisplayName">保存</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import store from '@/utils/store'

	export default {
		data() {
			return {
				// Core
				user: null,
				club: null,
				currentClubId: null,
				currentTab: 'home',
				currentView: 'home',

				// Toast
				toastVisible: false,
				toastMsg: '',

				// Transactions filter
				txFilter: 'all',

				// Member tab
				memberTab: 'list',
				avatarColors: ['#06d6a0', '#f59e0b', '#ef4444', '#8b5cf6', '#3b82f6', '#ec4899', '#14b8a6'],

				// Settings form
				settingsClubName: '',
				settingsBudget: 0,
				settingsInviteCode: '',

				// Data version counter (to trigger reactivity after data changes)
				dataVersion: 0,

				// Modal
				showTxModal: false,
				editingTxId: null,
				txForm: {
					amount: '',
					typeIndex: 0,
					categoryIndex: 0,
					desc: '',
					date: '',
					receipt: null,
				},
				txTypeOptions: ['支出'],
				categoryOptions: ['餐饮', '交通', '器材', '场地', '服装', '奖品', '其他'],

				// Confirm modal
				showConfirmModal: false,
				confirmTitle: '确认',
				confirmText: '确定执行此操作？',
				confirmCallback: null,

				// Reject modal
				showRejectModal: false,
				rejectTargetId: null,
				rejectReason: '',

				// Club switcher
				clubPickerNames: [],

				// Data
				scrollInto: '',
				showDisplayNameModal: false,
				displayNameEditValue: "",
			}
		},
		computed: {
			// Current role in this club
			currentRole() {
				if (!this.user || !this.club) return ''
				const membership = this.user.memberships && this.user.memberships.find(m => m.clubId === this.club.id)
				return membership ? membership.role : ''
			},
			isLeader() {
				return this.currentRole === '社长'
			},
			// User display name (fallback to username)
			displayName() {
				return this.user ? (this.user.displayName || this.user.username) : ""
			},

			// Whether user can leave this club (not the creator 社长)
			canLeaveClub() {
				if (!this.user || !this.club) return false
				if (this.club.createdBy === this.user.id) return false
				return this.user.memberships && this.user.memberships.some(m => m.clubId === this.club.id)
			},

			// Home
			clubTxs() {
				this.dataVersion
				if (!this.currentClubId) return []
				return store.DB.txs().filter(t => t.clubId === this.currentClubId)
			},
			approvedTxs() {
				return this.clubTxs.filter(t => t.status === 'approved' && !t.reversalOf)
			},
			monthlyExpense() {
				return this.approvedTxs.filter(t => t.type === 'expense')
					.reduce((s, t) => s + t.amount, 0).toFixed(2)
			},
			budgetRemaining() {
				if (!this.club) return '0.00'
				const expense = parseFloat(this.monthlyExpense)
				return Math.max(0, this.club.budget - expense).toFixed(2)
			},
			budgetPct() {
				if (!this.club || this.club.budget <= 0) return 0
				const expense = parseFloat(this.monthlyExpense)
				return Math.min(100, (expense / this.club.budget) * 100)
			},
			chartData() {
				const expenseTxs = this.approvedTxs.filter(t => t.type === 'expense')
				const categories = {}
				expenseTxs.forEach(t => {
					categories[t.category] = (categories[t.category] || 0) + t.amount
				})
				return Object.keys(categories).map(k => ({ label: k, value: categories[k] }))
			},
			recentTxs() {
				const all = this.approvedTxs.concat(
					this.clubTxs.filter(t => t.status === 'pending' || t.status === 'reversed')
				)
				return [...all].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
			},

			// Transactions
			pendingTxs() {
				return this.clubTxs.filter(t => t.status === 'pending')
			},
			listTxs() {
				let txs = this.clubTxs
				if (this.txFilter === 'pending') {
					if (!this.isLeader) {
						return txs.filter(t => t.status === 'pending' && t.operatorId === this.user.id)
					}
					return []
				}
				if (this.txFilter === 'approved') {
					txs = txs.filter(t => t.status === 'approved')
				} else if (this.txFilter === 'expense') {
					txs = txs.filter(t => t.type === 'expense' && (t.status === 'approved' || t.status === 'reversed'))
				} else {
					txs = txs.filter(t => t.status !== 'pending')
				}
				return [...txs].sort((a, b) => b.date.localeCompare(a.date))
			},
			statExpense() {
				return this.approvedTxs.filter(t => t.type === 'expense')
					.reduce((s, t) => s + t.amount, 0).toFixed(2)
			},

			// My
			unreadCount() {
				this.dataVersion
				if (!this.user) return 0
				return store.DB.msgs().filter(m => m.userId === this.user.id && !m.isRead).length
			},

			// Members
			members() {
				this.dataVersion
				if (!this.club) return []
				const clubMembers = store.DB.members().filter(m => m.clubId === this.club.id && m.status !== 1)
				const users = store.DB.users()
				return clubMembers.map(m => {
					const u = users.find(u => u.id === m.userId)
					return {
						id: m.userId,
						username: u ? u.username : '(未知)',
						displayName: u ? u.displayName : '',
						clubRole: m.role,
						joinedAt: m.joinedAt,
					}
				})
			},
			requestsList() {
				this.dataVersion
				if (!this.club) return []
				return store.DB.requests().filter(r => r.clubId === this.club.id && r.status === 'pending')
			},

			// Logs
			logsList() {
				this.dataVersion
				if (!this.club) return []
				return [...store.DB.logs().filter(l => l.clubId === this.club.id)].reverse()
			},

			// Messages
			messagesList() {
				this.dataVersion
				if (!this.user) return []
				return [...store.DB.msgs().filter(m => m.userId === this.user.id)].reverse()
			},

			// Is main view
			isMainView() {
				return ['home', 'transactions', 'my'].includes(this.currentView)
			},
		},
		onLoad() {
			this.loadUserData()
		},
		onShow() {
			// onShow不重复加载，避免循环
		},
		onReady() {
			this.$nextTick(() => {
				this.drawChart()
			})
		},
		methods: {
			statusLabel(status) {
				const map = { approved: '已通过', pending: '待审批', rejected: '已拒绝', reversed: '已冲销' }
				return map[status] || status
			},

			/**
			 * 从云端加载数据并刷新本地缓存
			 */
			async _refreshCache() {
				if (!this.user || !this.user.id) return
				await store.DB.loadAll(this.user.id)
				// 从缓存重建 user 和 club
				const freshUser = store.DB.users().find(u => u.id === this.user.id)
				if (freshUser) {
					const myMems = store.DB.members().filter(m => m.userId === this.user.id && m.status !== 1)
					freshUser.memberships = myMems.map(m => ({
						clubId: m.clubId,
						role: m.role,
						joinedAt: m.joinedAt,
						nickname: m.nickname || '',
					}))
					this.user = freshUser
				}
				if (this.currentClubId) {
					this.club = store.DB.clubs().find(c => c.id === this.currentClubId)
				}
				this.dataVersion++
			},

			async loadUserData() {
				try {
					const savedId = uni.getStorageSync('currentStudentId')
					if (!savedId) {
						uni.redirectTo({ url: '/pages/index/index' })
						return
					}
					// 从云端加载
					await store.DB.loadAll(savedId)
					const users = store.DB.users()
					const freshUser = users.find(u => u.id === savedId)
					if (!freshUser) {
						uni.redirectTo({ url: '/pages/index/index' })
						return
					}
					// 附加 memberships（从 club-members 缓存重建）
					const myMems = store.DB.members().filter(m => m.userId === savedId && m.status !== 1)
					freshUser.memberships = myMems.map(m => ({
						clubId: m.clubId,
						role: m.role,
						joinedAt: m.joinedAt,
						nickname: m.nickname || '',
					}))
					this.user = freshUser

					if (!freshUser.memberships || freshUser.memberships.length === 0) {
						uni.setStorageSync('hasMemberships', 'false')
						uni.redirectTo({ url: '/pages/club/club' })
						return
					}

					// 确定当前社团
					const savedClubId = uni.getStorageSync('currentClubId')
					if (savedClubId && freshUser.memberships.some(m => m.clubId === savedClubId)) {
						this.currentClubId = savedClubId
					} else {
						this.currentClubId = freshUser.memberships[0].clubId
						uni.setStorageSync('currentClubId', this.currentClubId)
					}

					const clubs = store.DB.clubs()
					this.club = clubs.find(c => c.id === this.currentClubId)
					if (!this.club) {
						// 社团已被删除
						freshUser.memberships = freshUser.memberships.filter(m => m.clubId !== this.currentClubId)
						if (freshUser.memberships.length === 0) {
							uni.setStorageSync('hasMemberships', 'false')
							uni.redirectTo({ url: '/pages/club/club' })
							return
						}
						this.currentClubId = freshUser.memberships[0].clubId
						uni.setStorageSync('currentClubId', this.currentClubId)
						this.club = clubs.find(c => c.id === this.currentClubId)
					}

					// 加载社团切换器
					this.loadClubPicker()
					// 检查预算预警
					this.checkBudgetWarning()
					// 画图表
					this.$nextTick(() => this.drawChart())
				} catch (e) {
					uni.redirectTo({ url: '/pages/index/index' })
				}
			},

			loadClubPicker() {
				if (!this.user || !this.user.memberships) return
				const clubs = store.DB.clubs()
				this.clubPickerNames = this.user.memberships.map(m => {
					const c = clubs.find(cl => cl.id === m.clubId)
					return (c ? c.name : '(已解散)') + ' (' + (m.role === '社长' ? '社长' : '社员') + ')'
				})
			},

			onClubChange(e) {
				const idx = parseInt(e.detail.value)
				const newClubId = this.user.memberships[idx].clubId
				if (newClubId === this.currentClubId) return
				uni.setStorageSync('currentClubId', newClubId)
				this.currentClubId = newClubId
				const clubs = store.DB.clubs()
				this.club = clubs.find(c => c.id === this.currentClubId)
				this.loadClubPicker()
				this.dataVersion++
				this.$nextTick(() => this.drawChart())
			},

			async checkBudgetWarning() {
				if (!this.club || !this.user) return
				const expense = parseFloat(this.monthlyExpense)
				const pct = this.club.budget > 0 ? (expense / this.club.budget) * 100 : 0
				if (pct >= 80 && this.isLeader) {
					const msgs = store.DB.msgs()
					const hasWarning = msgs.some(m => m.userId === this.user.id && m.title === '预算预警' && m.content && m.content.includes(this.club.name))
					if (!hasWarning) {
						try {
							const co = store.getStudentCo()
							await co.createMessage({
								userId: this.user.id,
								title: '预算预警',
								content: `社团「${this.club.name}」本月支出已达预算的 ${pct.toFixed(0)}%，请合理规划经费。`
							})
							await this._refreshCache()
						} catch (e) {
							console.error('预算预警发送失败', e)
						}
					}
				}
			},

			// ===== NAVIGATION =====
			switchTab(tab) {
				this.currentTab = tab
				this.currentView = tab
				this.scrollInto = 'scroll' + Date.now()
				if (tab === 'home') {
					this.$nextTick(() => this.drawChart())
				}
			},

			switchMainView(view) {
				if ((view === 'members' || view === 'logs' || view === 'settings') && !this.isLeader) {
					this.showToast('仅社长可访问')
					return
				}
				this.currentView = view
				if (view === 'settings') {
					this.settingsClubName = this.club ? this.club.name : ''
					this.settingsBudget = this.club ? this.club.budget : 0
					this.settingsInviteCode = this.club ? this.club.inviteCode : ''
				}
				this.scrollInto = 'scroll' + Date.now()
			},

			goBack() {
				this.currentView = this.currentTab
			},

			// ===== TOAST =====
			showToast(msg) {
				this.toastMsg = msg
				this.toastVisible = true
				clearTimeout(this._toastTimer)
				this._toastTimer = setTimeout(() => { this.toastVisible = false }, 2000)
			},

			// ===== TRANSACTIONS FILTER =====
			setTxFilter(filter) {
				this.txFilter = filter
			},

			canEditTx(tx) {
				if (!this.user) return false
				if (tx.status && tx.status !== 'pending') return false
				return this.isLeader || tx.operatorId === this.user.id
			},

			canReversal(tx) {
				if (!this.isLeader) return false
				if (tx.status !== 'approved') return false
				if (tx.reversalOf) return false
				const txs = store.DB.txs()
				if (txs.some(t => t.reversalOf === tx.id)) return false
				return true
			},

			// ===== CHART =====
			drawChart() {
				if (this.chartData.length === 0) return
				const ctx = uni.createCanvasContext('pieChart', this)
				const totalWidth = 200
				const totalHeight = 200
				const cx = totalWidth / 2
				const cy = totalHeight / 2
				const radius = 75

				const colors = ['#06d6a0', '#f59e0b', '#ef4444', '#8b5cf6', '#3b82f6', '#ec4899', '#14b8a6']
				const total = this.chartData.reduce((s, d) => s + d.value, 0)
				let startAngle = -Math.PI / 2

				this.chartData.forEach((d, i) => {
					const sliceAngle = (d.value / total) * 2 * Math.PI
					const endAngle = startAngle + sliceAngle

					ctx.beginPath()
					ctx.moveTo(cx, cy)
					ctx.arc(cx, cy, radius, startAngle, endAngle)
					ctx.closePath()
					ctx.setFillStyle(colors[i % colors.length])
					ctx.fill()

					startAngle = endAngle
				})

				// Center hole for donut effect
				ctx.beginPath()
				ctx.arc(cx, cy, 35, 0, 2 * Math.PI)
				ctx.setFillStyle('#0d0d1a')
				ctx.fill()

				ctx.draw()
			},

			// ===== TX MODAL =====
			openTxModal(id) {
				this.editingTxId = id || null
				this.showTxModal = true

				if (!this.user || !this.club) return

				if (id) {
					const txs = store.DB.txs()
					const tx = txs.find(t => t.id === id)
					if (tx) {
						this.txForm.amount = String(tx.amount)
						this.txForm.typeIndex = tx.type === 'expense' ? 0 : 0
						const catIdx = this.categoryOptions.indexOf(tx.category)
						this.txForm.categoryIndex = catIdx >= 0 ? catIdx : 0
						this.txForm.desc = tx.description || ''
						this.txForm.date = tx.date
						this.txForm.receipt = null
					}
				} else {
					const today = new Date()
					const y = today.getFullYear()
					const m = String(today.getMonth() + 1).padStart(2, '0')
					const d = String(today.getDate()).padStart(2, '0')
					this.txForm.amount = ''
					this.txForm.typeIndex = 0
					this.txForm.categoryIndex = 0
					this.txForm.desc = ''
					this.txForm.date = y + '-' + m + '-' + d
					this.txForm.receipt = null
				}
			},

			closeTxModal() {
				this.showTxModal = false
				this.editingTxId = null
			},

			onTxTypeChange(e) {
				this.txForm.typeIndex = parseInt(e.detail.value)
			},
			onCategoryChange(e) {
				this.txForm.categoryIndex = parseInt(e.detail.value)
			},
			onDateChange(e) {
				this.txForm.date = e.detail.value
			},

			async saveTx() {
				const amount = parseFloat(this.txForm.amount)
				const type = 'expense'
				const category = this.categoryOptions[this.txForm.categoryIndex]
				const description = this.txForm.desc.trim()
				const date = this.txForm.date

				if (!amount || amount <= 0) {
					this.showToast('请输入有效金额')
					return
				}
				if (!date) {
					this.showToast('请选择日期')
					return
				}

				try {
					const co = store.getStudentCo()

					if (this.editingTxId) {
						// 编辑待审批交易
						const res = await co.updateTransaction(this.editingTxId, {
							amount,
							category,
							description: description || category,
							date
						})
						if (res.errCode !== 0) throw new Error(res.errMsg)
					} else {
						// 新建交易
						const status = this.isLeader ? 'approved' : 'pending'
						const res = await co.createTransaction({
							clubId: this.club.id,
							amount,
							type,
							category,
							description: description || category,
							date,
							operatorId: this.user.id,
							operatorName: this.displayName,
							status
						})
						if (res.errCode !== 0) throw new Error(res.errMsg)

						await co.createLog({
							clubId: this.club.id,
							operatorName: this.displayName,
							action: this.isLeader ? '添加记账' : '提交经费申请',
							target: `${category} ¥${amount}`
						})

							if (!this.isLeader) {
								// 通知社长（从 club-members 缓存查找）
								const leaderMems = store.DB.members().filter(m => m.clubId === this.club.id && m.role === '社长' && m.status !== 1)
								const users = store.DB.users()
								const leaders = leaderMems.map(m => users.find(u => u.id === m.userId)).filter(Boolean)
							for (const l of leaders) {
								await co.createMessage({
									userId: l.id,
									title: '新经费申请',
									content: `${this.displayName} 提交了一笔 ${category} ¥${amount} 的经费申请，请审批。`
								})
							}
						}
					}

					await this._refreshCache()
					this.showToast(this.editingTxId ? '更新成功' : (this.isLeader ? '添加成功' : '申请已提交，等待社长审批'))
				} catch (e) {
					console.error('保存交易失败', e)
					this.showToast('操作失败，请重试')
				}
				this.closeTxModal()
			},

			// ===== APPROVAL FLOW =====
			async approveTx(txId) {
				try {
					const co = store.getStudentCo()
					const txs = store.DB.txs()
					const tx = txs.find(t => t.id === txId)
					if (!tx) return

					const res = await co.updateTransaction(txId, {
						status: 'approved',
						reviewedBy: this.user.id,
						reviewedAt: Date.now()
					})
					if (res.errCode !== 0) throw new Error(res.errMsg)

					await co.createMessage({
						userId: tx.operatorId,
						title: '经费申请已批准',
						content: `您在「${this.club.name}」的 ${tx.category} ¥${tx.amount} 经费申请已获批准。`
					})
					await co.createLog({
						clubId: this.club.id,
						operatorName: this.displayName,
						action: '批准经费',
						target: `${tx.category} ¥${tx.amount}`
					})
					await this._refreshCache()
					this.showToast('已批准')
				} catch (e) {
					console.error('审批失败', e)
					this.showToast('操作失败')
				}
			},

			openRejectModal(txId) {
				this.rejectTargetId = txId
				this.rejectReason = ''
				this.showRejectModal = true
			},

			closeRejectModal() {
				this.showRejectModal = false
				this.rejectTargetId = null
				this.rejectReason = ''
			},

			async doReject() {
				if (!this.rejectTargetId) return
				try {
					const co = store.getStudentCo()
					const txs = store.DB.txs()
					const tx = txs.find(t => t.id === this.rejectTargetId)
					if (!tx) return

					const reason = this.rejectReason || '社长未填写原因'
					const res = await co.updateTransaction(this.rejectTargetId, {
						status: 'rejected',
						rejectReason: reason,
						reviewedBy: this.user.id,
						reviewedAt: Date.now()
					})
					if (res.errCode !== 0) throw new Error(res.errMsg)

					await co.createMessage({
						userId: tx.operatorId,
						title: '经费申请被拒绝',
						content: `您在「${this.club.name}」的 ${tx.category} ¥${tx.amount} 经费申请被拒绝。原因：${reason}`
					})
					await co.createLog({
						clubId: this.club.id,
						operatorName: this.displayName,
						action: '拒绝经费',
						target: `${tx.category} ¥${tx.amount}（${reason}）`
					})
					await this._refreshCache()
					this.showToast('已拒绝')
				} catch (e) {
					console.error('拒绝失败', e)
					this.showToast('操作失败')
				}
				this.closeRejectModal()
			},

			// ===== REVERSAL =====
			reverseTx(txId) {
				this.confirmTitle = '确认冲销'
				this.confirmText = '将创建一笔冲销记录，原记录标记为"已冲销"。余额将恢复对应金额。确定要冲销此笔记录吗？'
				this.confirmCallback = async () => {
					try {
						const co = store.getStudentCo()
						const txs = store.DB.txs()
						const original = txs.find(t => t.id === txId)
						if (!original) return

						// 创建冲销记录
						await co.createTransaction({
							clubId: this.club.id,
							amount: original.amount,
							type: 'expense',
							category: original.category,
							description: '冲销：' + (original.description || original.category),
							date: new Date().toISOString().slice(0, 10),
							operatorId: this.user.id,
							operatorName: this.displayName,
							status: 'approved',
							reversalOf: original.id
						})
						// 标记原交易为已冲销
						await co.updateTransaction(txId, { status: 'reversed' })

						await co.createLog({
							clubId: this.club.id,
							operatorName: this.displayName,
							action: '冲销记账',
							target: `${original.category} ¥${original.amount}`
						})
						await this._refreshCache()
						this.showToast('已冲销')
					} catch (e) {
						console.error('冲销失败', e)
						this.showToast('操作失败')
					}
				}
				this.showConfirmModal = true
			},

			// ===== LEAVE CLUB =====
			confirmLeaveClub() {
				this.confirmTitle = '退出社团'
				this.confirmText = `确定要退出「${this.club.name}」吗？历史数据保留，所有待审批申请将自动撤回。`
				this.confirmCallback = () => { this.doLeaveClub() }
				this.showConfirmModal = true
			},

			async doLeaveClub() {
				if (!this.user || !this.club) return
				const clubId = this.club.id
				try {
					const co = store.getStudentCo()

					// 自动驳回该用户的待审批申请
					await co.rejectPendingRequests(this.user.id, clubId)

					// 通知社长（从 club-members 缓存查找）
					const leaderMems = store.DB.members().filter(m => m.clubId === clubId && m.role === '社长' && m.status !== 1)
					const users = store.DB.users()
					const leaders = leaderMems.map(m => users.find(u => u.id === m.userId)).filter(Boolean)
					for (const l of leaders) {
						await co.createMessage({
							userId: l.id,
							title: '成员退出社团',
							content: `成员 ${this.displayName} 已退出社团。`
						})
					}
					// 通知自己
					await co.createMessage({
						userId: this.user.id,
						title: '已退出社团',
						content: `您已退出「${this.club.name}」，历史数据已保留。`
					})

					// 移除成员关系
					await co.removeMember(clubId, this.user.id)

					await co.createLog({
						clubId,
						operatorName: this.displayName,
						action: '退出社团',
						target: this.club.name
					})

					await this._refreshCache()

					// 重定向
					if (this.user.memberships.length > 0) {
						uni.setStorageSync('currentClubId', this.user.memberships[0].clubId)
						this.showToast('已退出社团')
						setTimeout(() => { uni.redirectTo({ url: '/pages/main/main' }) }, 500)
					} else {
						uni.setStorageSync('hasMemberships', 'false')
						this.showToast('已退出社团')
						setTimeout(() => { uni.redirectTo({ url: '/pages/club/club' }) }, 500)
					}
				} catch (e) {
					console.error('退出社团失败', e)
					this.showToast('操作失败')
				}
			},

			// ===== MEMBER MANAGEMENT =====
			renderMembers() { /* computed handles it */ },
			renderRequests() { /* computed handles it */ },

			async removeMember(userId) {
				this.confirmTitle = '确认移除'
				this.confirmText = '确定要移除该成员吗？'
				this.confirmCallback = async () => {
					try {
						const co = store.getStudentCo()
						const users = store.DB.users()
						const user = users.find(u => u.id === userId)

						await co.removeMember(this.club.id, userId)

						await co.createMessage({
							userId,
							title: '被移出社团',
							content: `您已被移出「${this.club.name}」。`
						})
						await co.createLog({
							clubId: this.club.id,
							operatorName: this.displayName,
							action: '移除成员',
							target: user ? user.username : '未知'
						})
						await this._refreshCache()
						this.showToast('已移除')
					} catch (e) {
						console.error('移除成员失败', e)
						this.showToast('操作失败')
					}
				}
				this.showConfirmModal = true
			},

			// ===== REQUESTS =====
			async approveRequest(requestId) {
				try {
					const co = store.getStudentCo()
					const requests = store.DB.requests()
					const req = requests.find(r => r.id === requestId)
					if (!req) return

					await co.updateRequest(requestId, { status: 'approved' })
					await co.addMember({
						clubId: req.clubId,
						userId: req.userId,
						role: '普通社员'
					})
					await co.createMessage({
						userId: req.userId,
						title: '入社申请已批准',
						content: `您加入「${this.club.name}」的申请已被批准！`
					})
					await co.createLog({
						clubId: this.club.id,
						operatorName: this.displayName,
						action: '批准入社',
						target: req.userName
					})
					await this._refreshCache()
					this.showToast('已批准')
				} catch (e) {
					console.error('批准入社失败', e)
					this.showToast('操作失败')
				}
			},

			async rejectRequest(requestId) {
				try {
					const co = store.getStudentCo()
					const requests = store.DB.requests()
					const req = requests.find(r => r.id === requestId)
					if (!req) return

					await co.updateRequest(requestId, { status: 'rejected' })
					await co.createMessage({
						userId: req.userId,
						title: '入社申请被拒绝',
						content: `您加入「${this.club.name}」的申请已被拒绝。`
					})
					await co.createLog({
						clubId: this.club.id,
						operatorName: this.displayName,
						action: '拒绝入社',
						target: req.userName
					})
					await this._refreshCache()
					this.showToast('已拒绝')
				} catch (e) {
					console.error('拒绝入社失败', e)
					this.showToast('操作失败')
				}
			},

			// ===== LOGS =====
			async addLog(action, target) {
				if (!this.club) return
				try {
					const co = store.getStudentCo()
					await co.createLog({
						clubId: this.club.id,
						operatorName: this.displayName,
						action,
						target
					})
				} catch (e) {
					console.error('记录日志失败', e)
				}
			},

			// ===== MESSAGES =====
			async markMsgRead(msgId) {
				try {
					const co = store.getStudentCo()
					await co.markMessageRead(msgId)
					const msgs = store.DB.msgs()
					const m = msgs.find(msg => msg.id === msgId)
					if (m) m.isRead = true
					this.dataVersion++
				} catch (e) {
					console.error('标记已读失败', e)
				}
			},

			// ===== SETTINGS =====
			async saveSettings() {
				const name = this.settingsClubName.trim()
				const budget = parseFloat(this.settingsBudget) || 0
				if (!name) {
					this.showToast('请输入社团名称')
					return
				}
				try {
					const co = store.getStudentCo()
					await co.updateClub(this.club.id, { name, budget })
					await this._refreshCache()
					this.showToast('设置已保存')
				} catch (e) {
					console.error('保存设置失败', e)
					this.showToast('保存失败')
				}
			},

			async regenerateInviteCode() {
				try {
					const code = Math.random().toString(36).substring(2, 8).toUpperCase()
					const co = store.getStudentCo()
					await co.updateClub(this.club.id, { inviteCode: code })
					await this._refreshCache()
					this.club = store.DB.clubs().find(c => c.id === this.currentClubId)
					if (this.club) {
						this.settingsInviteCode = this.club.inviteCode
					}
					this.showToast('邀请码已更新：' + code)
				} catch (e) {
					console.error('重新生成邀请码失败', e)
					this.showToast('操作失败')
				}
			},

			// ===== EXPORT =====
			exportData() {
				if (!this.club) return
				const txs = store.DB.txs().filter(t => t.clubId === this.club.id && t.status === 'approved' && !t.reversalOf)

				let csv = '类型,分类,金额,备注,日期,经手人\n'
				txs.forEach(t => {
					const type = t.type === 'expense' ? '支出' : '收入'
					csv += `${type},${t.category},${t.amount},${t.description || ''},${t.date},${t.operatorName}\n`
				})

				uni.setClipboardData({
					data: csv,
					success: () => {
						this.showToast('数据已复制到剪贴板')
					},
				})
			},

			// ===== CONFIRM =====
			closeConfirm() {
				this.showConfirmModal = false
				this.confirmCallback = null
			},

			doConfirm() {
				if (this.confirmCallback) this.confirmCallback()
				this.closeConfirm()
			},

			// ===== LOGOUT =====
			goToClubPage() {
					uni.redirectTo({ url: '/pages/club/club' })
				},
			openDisplayNameEditor() {
				this.displayNameEditValue = this.user ? (this.user.displayName || "") : ""
				this.showDisplayNameModal = true
			},

			closeDisplayNameEditor() {
				this.showDisplayNameModal = false
				this.displayNameEditValue = ""
			},

			async saveDisplayName() {
				if (!this.user) return
				const val = this.displayNameEditValue.trim()
				try {
					const co = store.getStudentCo()
					await co.updateStudent(this.user.id, { displayName: val || undefined })
					await this._refreshCache()
				} catch (e) {
					console.error('保存显示名失败', e)
				}
				this.closeDisplayNameEditor()
			},

			handleLogout() {
				uni.removeStorageSync('currentStudentId')
				uni.removeStorageSync('currentClubId')
				uni.removeStorageSync('hasMemberships')
				uni.redirectTo({ url: '/pages/index/index' })
			},

			onScrollToLower() {},
		},
	}
</script>

<style>
	/* ============================================================
	   BASE & GLOBAL
	   ============================================================ */
	.main-page {
		display: flex;
		flex-direction: column;
		height: 100vh;
		background: #07070d;
		position: relative;
		overflow: hidden;
		color: #fff;
		font-size: 14px;
	}

	/* ============================================================
	   ANIMATED ORBS
	   ============================================================ */
	.orb {
		position: fixed;
		border-radius: 50%;
		filter: blur(100px);
		opacity: 0.25;
		pointer-events: none;
		z-index: 0;
	}
	.orb-1 {
		width: 350px;
		height: 350px;
		background: #06d6a0;
		top: -120px;
		right: -120px;
		animation: orbFloat 12s ease-in-out infinite;
	}
	.orb-2 {
		width: 300px;
		height: 300px;
		background: #3b82f6;
		bottom: 10%;
		left: -150px;
		animation: orbFloat 15s ease-in-out infinite;
		animation-delay: -5s;
	}
	.orb-3 {
		width: 200px;
		height: 200px;
		background: #f59e0b;
		bottom: -80px;
		right: 20%;
		animation: orbFloat 10s ease-in-out infinite;
		animation-delay: -8s;
	}
	@keyframes orbFloat {
		0%, 100% { transform: translate(0, 0) scale(1); }
		33% { transform: translate(30px, -30px) scale(1.1); }
		66% { transform: translate(-20px, 25px) scale(0.9); }
	}

	/* ============================================================
	   TOAST
	   ============================================================ */
	.toast {
		position: fixed;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%) translateY(10px);
		background: rgba(0, 0, 0, 0.85);
		backdrop-filter: blur(12px);
		color: #fff;
		padding: 14px 28px;
		border-radius: 12px;
		font-size: 14px;
		font-weight: 500;
		z-index: 300;
		opacity: 0;
		transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
		pointer-events: none;
		white-space: nowrap;
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	.toast.show {
		opacity: 1;
		transform: translate(-50%, -50%) translateY(0);
	}

	/* ============================================================
	   HEADER
	   ============================================================ */
	.header {
		background: transparent;
		padding: 48px 20px 12px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
		position: relative;
		z-index: 2;
	}
	.header-slim {
		padding-top: 48px;
		padding-bottom: 8px;
	}
	.header-title {
		font-size: 22px;
		font-weight: 800;
		color: #fff;
		letter-spacing: 0.5px;
	}
	.header-club-row {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.club-switcher {
		display: inline-flex;
		align-items: center;
	}
	.club-switcher-icon {
		font-size: 10px;
		color: rgba(255, 255, 255, 0.3);
		padding: 4px;
	}
	.header-meta {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 4px;
		font-size: 12px;
		color: rgba(255, 255, 255, 0.4);
	}
	.header-balance {
		color: rgba(255, 255, 255, 0.5);
	}
	.header-role {
		color: rgba(6, 214, 160, 0.8);
	}
	.header-dot {
		opacity: 0.3;
	}
	.header-avatar {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: linear-gradient(135deg, rgba(6, 214, 160, 0.2), rgba(59, 130, 246, 0.2));
		border: 1.5px solid rgba(255, 255, 255, 0.1);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 16px;
		font-weight: 700;
		color: #fff;
	}
	.header-avatar:active {
		transform: scale(0.92);
	}
	.header-back {
		font-size: 13px;
		color: rgba(255, 255, 255, 0.4);
		padding: 6px 12px;
		border-radius: 8px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		transition: all 0.2s ease;
	}
	.header-back:active {
		background: rgba(255, 255, 255, 0.06);
	}

	/* ============================================================
	   SCROLL CONTENT
	   ============================================================ */
	.scroll-content {
		flex: 1;
		min-height: 0;
		padding: 12px 16px 24px;
		box-sizing: border-box;
		position: relative;
		z-index: 1;
	}

	/* ============================================================
	   GLASS CARD
	   ============================================================ */
	.glass-card {
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 20px;
		padding: 20px;
		margin-bottom: 14px;
		animation: fadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.1s + 0.1s);
	}
	@keyframes fadeSlideUp {
		from { opacity: 0; transform: translateY(16px); }
		to { opacity: 1; transform: translateY(0); }
	}
	.glass-card-title {
		font-size: 15px;
		font-weight: 700;
		color: #fff;
		margin-bottom: 14px;
		display: block;
	}
	.glass-card-title-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 14px;
	}
	.glass-card-title-row .glass-card-title {
		margin-bottom: 0;
	}

	/* ============================================================
	   BALANCE CARD
	   ============================================================ */
	.balance-card {
		background: linear-gradient(135deg, rgba(6, 214, 160, 0.12), rgba(59, 130, 246, 0.08));
		border: 1px solid rgba(6, 214, 160, 0.15);
		border-radius: 24px;
		padding: 24px;
		margin-bottom: 16px;
		position: relative;
		overflow: hidden;
		animation: fadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.1s);
	}
	.balance-glow {
		position: absolute;
		top: -50%;
		right: -30%;
		width: 200px;
		height: 200px;
		background: radial-gradient(circle, rgba(6, 214, 160, 0.2), transparent 70%);
		border-radius: 50%;
		animation: glowPulse 4s ease-in-out infinite;
	}
	@keyframes glowPulse {
		0%, 100% { opacity: 0.5; transform: scale(1); }
		50% { opacity: 1; transform: scale(1.2); }
	}
	.balance-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 4px;
		position: relative;
		z-index: 1;
	}
	.balance-label {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.5);
		letter-spacing: 1px;
		text-transform: uppercase;
	}
	.balance-period {
		font-size: 11px;
		color: rgba(6, 214, 160, 0.7);
		background: rgba(6, 214, 160, 0.1);
		padding: 3px 10px;
		border-radius: 6px;
		font-weight: 600;
	}
	.balance-amount {
		font-size: 36px;
		font-weight: 800;
		color: #fff;
		margin: 8px 0 16px;
		position: relative;
		z-index: 1;
		letter-spacing: -0.5px;
	}
	.balance-row {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-bottom: 16px;
		position: relative;
		z-index: 1;
	}
	.balance-item {
		flex: 1;
	}
	.bi-label {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.4);
		display: block;
		margin-bottom: 2px;
	}
	.bi-value {
		font-size: 17px;
		font-weight: 700;
	}
	.bi-value.income {
		color: #06d6a0;
	}
	.bi-value.expense {
		color: #ef4444;
	}
	.bi-value.budget {
		color: #3b82f6;
	}
	.balance-divider {
		width: 1px;
		height: 32px;
		background: rgba(255, 255, 255, 0.08);
	}
	.budget-section {
		position: relative;
		z-index: 1;
		border-top: 1px solid rgba(255, 255, 255, 0.06);
		padding-top: 14px;
	}
	.budget-text {
		display: flex;
		justify-content: space-between;
		font-size: 12px;
		color: rgba(255, 255, 255, 0.5);
	}
	.progress-bar {
		height: 6px;
		background: rgba(255, 255, 255, 0.06);
		border-radius: 3px;
		overflow: hidden;
		margin-top: 8px;
	}
	.progress-fill {
		height: 100%;
		background: linear-gradient(90deg, #06d6a0, #10b981);
		border-radius: 3px;
		transition: width 0.6s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.progress-fill.danger {
		background: linear-gradient(90deg, #f59e0b, #ef4444);
	}

	/* ============================================================
	   CHART
	   ============================================================ */
	.chart-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
	}
	.pie-canvas {
		width: 200px;
		height: 200px;
	}
	.chart-legend {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		justify-content: center;
	}
	.legend-item {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.legend-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
	}
	.legend-label {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.6);
	}
	.legend-value {
		font-size: 11px;
		font-weight: 600;
		color: rgba(255, 255, 255, 0.4);
	}

	/* ============================================================
	   TRANSACTION LIST ITEM
	   ============================================================ */
	.tx-item {
		display: flex;
		align-items: center;
		padding: 14px 0;
		border-bottom: 1px solid rgba(255, 255, 255, 0.04);
		animation: txIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--i) * 0.05s + 0.1s);
		position: relative;
	}
	.tx-item:last-child {
		border-bottom: none;
	}
	@keyframes txIn {
		from { opacity: 0; transform: translateX(-8px); }
		to { opacity: 1; transform: translateX(0); }
	}
	.tx-icon {
		width: 38px;
		height: 38px;
		border-radius: 12px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-right: 12px;
		flex-shrink: 0;
		font-size: 16px;
		font-weight: 700;
	}
	.tx-icon.expense {
		background: rgba(239, 68, 68, 0.12);
		color: #ef4444;
	}
	.tx-icon.income {
		background: rgba(6, 214, 160, 0.12);
		color: #06d6a0;
	}
	.tx-icon.reversal {
		background: rgba(139, 92, 246, 0.12);
		color: #8b5cf6;
	}
	.tx-info {
		flex: 1;
		min-width: 0;
	}
	.tx-category {
		font-size: 14px;
		font-weight: 600;
		color: #fff;
	}
	.tx-desc {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.35);
		margin-top: 2px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.tx-amount {
		text-align: right;
		margin-right: 8px;
	}
	.tx-amount-value {
		font-size: 15px;
		font-weight: 700;
	}
	.tx-amount.income .tx-amount-value {
		color: #06d6a0;
	}
	.tx-amount.expense {
		color: #ef4444;
	}
	.tx-amount.expense .tx-amount-value {
		color: #ef4444;
	}
	.tx-right {
		text-align: right;
		min-width: 80px;
	}
	.tx-right .tx-amount {
		font-size: 15px;
		font-weight: 700;
	}
	.tx-right .tx-amount.income {
		color: #06d6a0;
	}
	.tx-right .tx-amount.expense {
		color: #ef4444;
	}
	.tx-date {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.25);
		margin-top: 2px;
		display: inline;
	}
	.tx-status-row {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 2px;
	}
	.tx-status-badge {
		font-size: 10px;
		font-weight: 600;
		padding: 1px 6px;
		border-radius: 4px;
	}
	.tx-status-badge.status-approved {
		background: rgba(6, 214, 160, 0.1);
		color: #06d6a0;
	}
	.tx-status-badge.status-pending {
		background: rgba(245, 158, 11, 0.1);
		color: #f59e0b;
	}
	.tx-status-badge.status-rejected {
		background: rgba(239, 68, 68, 0.1);
		color: #ef4444;
	}
	.tx-status-badge.status-reversed {
		background: rgba(139, 92, 246, 0.1);
		color: #8b5cf6;
	}
	.tx-delete {
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: rgba(239, 68, 68, 0.1);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 14px;
		color: rgba(239, 68, 68, 0.5);
	}
	.tx-delete:active {
		background: rgba(239, 68, 68, 0.2);
	}
	.tx-reversal-btn {
		padding: 4px 10px;
		font-size: 11px;
		font-weight: 600;
		border-radius: 6px;
		background: rgba(139, 92, 246, 0.1);
		color: #8b5cf6;
		margin-left: 8px;
		flex-shrink: 0;
	}
	.tx-reversal-btn:active {
		background: rgba(139, 92, 246, 0.2);
	}
	.tx-tag-reversal {
		display: inline-block;
		font-size: 9px;
		font-weight: 600;
		color: #8b5cf6;
		background: rgba(139, 92, 246, 0.1);
		padding: 1px 5px;
		border-radius: 3px;
		margin-left: 4px;
	}

	/* ============================================================
	   PENDING SECTION (社长的审批视图)
	   ============================================================ */
	.pending-section {
		margin-bottom: 16px;
		animation: fadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.08s);
	}
	.pending-tx-item {
		display: flex;
		align-items: center;
		padding: 14px 16px;
		background: rgba(245, 158, 11, 0.04);
		border: 1px solid rgba(245, 158, 11, 0.1);
		border-radius: 14px;
		margin-bottom: 8px;
		animation: txIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--i) * 0.05s + 0.1s);
	}
	.pending-actions {
		display: flex;
		gap: 6px;
		flex-shrink: 0;
		margin-left: 8px;
	}

	/* ============================================================
	   FILTER COUNT BADGE
	   ============================================================ */
	.filter-count {
		display: inline-block;
		background: #f59e0b;
		color: #fff;
		font-size: 10px;
		font-weight: 700;
		padding: 0 6px;
		border-radius: 8px;
		margin-left: 4px;
		min-width: 16px;
		text-align: center;
		line-height: 16px;
	}

	/* ============================================================
	   CARD LINK
	   ============================================================ */
	.card-link {
		font-size: 12px;
		color: rgba(6, 214, 160, 0.7);
		font-weight: 600;
		padding: 4px 0;
	}

	/* ============================================================
	   FILTER ROW
	   ============================================================ */
	.filter-row {
		display: flex;
		gap: 8px;
		margin-bottom: 14px;
		animation: fadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.08s);
		flex-wrap: wrap;
	}
	.filter-tab {
		padding: 8px 20px;
		border-radius: 10px;
		font-size: 13px;
		font-weight: 600;
		background: rgba(255, 255, 255, 0.04);
		color: rgba(255, 255, 255, 0.4);
		border: 1px solid rgba(255, 255, 255, 0.06);
		transition: all 0.25s ease;
		display: flex;
		align-items: center;
	}
	.filter-tab.active {
		background: rgba(6, 214, 160, 0.12);
		color: #06d6a0;
		border-color: rgba(6, 214, 160, 0.2);
	}

	/* ============================================================
	   STATS ROW
	   ============================================================ */
	.stats-row {
		display: flex;
		gap: 12px;
		margin-bottom: 16px;
		animation: fadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.08s);
	}
	.stat-box {
		flex: 1;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 16px;
		padding: 16px;
		text-align: center;
	}
	.stat-label {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.4);
		text-transform: uppercase;
		letter-spacing: 0.5px;
	}
	.stat-value {
		font-size: 20px;
		font-weight: 800;
		margin-top: 6px;
		display: block;
	}
	.stat-value.income {
		color: #06d6a0;
	}
	.stat-value.expense {
		color: #ef4444;
	}
	.stat-value.budget {
		color: #3b82f6;
	}

	/* ============================================================
	   TAB BAR
	   ============================================================ */
	.tab-bar {
		flex-shrink: 0;
		width: 100%;
		background: rgba(255, 255, 255, 0.03);
		border-top: 1px solid rgba(255, 255, 255, 0.06);
		display: flex;
		padding: 4px 0;
		padding-bottom: 12px;
		position: relative;
		z-index: 10;
	}
	.tab-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		font-size: 11px;
		color: rgba(255, 255, 255, 0.3);
		transition: all 0.25s ease;
		position: relative;
		padding: 6px 0;
	}
	.tab-item.active {
		color: #06d6a0;
	}
	.tab-icon-wrap {
		width: 32px;
		height: 24px;
		display: flex;
		align-items: center;
		justify-content: center;
		position: relative;
	}
	.tab-icon {
		font-size: 18px;
		transition: all 0.3s ease;
	}
	.tab-item.active .tab-icon {
		transform: translateY(-1px);
	}
	.tab-label {
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.5px;
	}

	/* ============================================================
	   FAB
	   ============================================================ */
	.fab {
		position: fixed;
		bottom: 80px;
		right: 20px;
		width: 54px;
		height: 54px;
		background: linear-gradient(135deg, #06d6a0, #059669);
		color: #fff;
		border-radius: 50%;
		font-size: 24px;
		font-weight: 300;
		box-shadow: 0 4px 24px rgba(6, 214, 160, 0.4);
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: center;
		animation: fabIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		transition: all 0.25s ease;
	}
	.fab:active {
		transform: scale(0.9);
	}
	@keyframes fabIn {
		from { opacity: 0; transform: scale(0.5) translateY(20px); }
		to { opacity: 1; transform: scale(1) translateY(0); }
	}
	.fab-icon {
		font-size: 22px;
		line-height: 1;
	}

	/* ============================================================
	   MODAL
	   ============================================================ */
	.modal-overlay {
		display: none;
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.7);
		backdrop-filter: blur(8px);
		z-index: 200;
		justify-content: center;
		align-items: flex-end;
	}
	.modal-overlay.active {
		display: flex;
	}
	.modal-overlay.active .modal {
		animation: modalUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	@keyframes modalUp {
		from { opacity: 0; transform: translateY(40px) scale(0.96); }
		to { opacity: 1; transform: translateY(0) scale(1); }
	}
	.modal {
		background: #0d0d1a;
		border-radius: 24px 24px 0 0;
		padding: 16px 24px 32px;
		width: 100%;
		max-height: 85vh;
		overflow-y: auto;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-bottom: none;
	}
	.modal-handle {
		width: 36px;
		height: 4px;
		background: rgba(255, 255, 255, 0.12);
		border-radius: 2px;
		margin: 0 auto 16px;
	}
	.modal-title {
		font-size: 18px;
		font-weight: 700;
		color: #fff;
		margin-bottom: 20px;
		text-align: center;
	}
	.modal-actions {
		display: flex;
		gap: 10px;
		margin-top: 20px;
	}
	.modal-actions .btn {
		flex: 1;
	}

	/* ===== MODAL FORM ===== */
	.form-row {
		display: flex;
		gap: 12px;
	}
	.picker {
		background: rgba(255, 255, 255, 0.04);
		border: 1.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		padding: 0 14px;
		height: 48px;
		display: flex;
		align-items: center;
	}
	.picker-value {
		font-size: 14px;
		color: rgba(255, 255, 255, 0.7);
		flex: 1;
	}

	/* ============================================================
	   PROFILE CARD
	   ============================================================ */
	.profile-card {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-bottom: 16px;
		padding: 20px;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 20px;
		animation: fadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.1s);
	}
	.profile-avatar {
		width: 52px;
		height: 52px;
		border-radius: 50%;
		background: linear-gradient(135deg, rgba(6, 214, 160, 0.2), rgba(59, 130, 246, 0.2));
		border: 2px solid rgba(6, 214, 160, 0.2);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 20px;
		font-weight: 700;
		color: #fff;
		flex-shrink: 0;
	}
	.profile-info {
		flex: 1;
	}
	.profile-name {
		font-size: 18px;
		font-weight: 700;
		color: #fff;
		display: block;
		margin-bottom: 4px;
	}
	.profile-club {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.35);
		margin-top: 4px;
		display: block;
	}
	.profile-username {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.3);
		margin-top: 2px;
		display: block;
	}

	/* ============================================================
	   ROLE BADGE
	   ============================================================ */
	.role-badge {
		display: inline-block;
		font-size: 10px;
		font-weight: 700;
		padding: 3px 10px;
		border-radius: 6px;
		letter-spacing: 0.5px;
	}
	.role-badge.leader {
		background: rgba(6, 214, 160, 0.12);
		color: #06d6a0;
	}
	.role-badge.member {
		background: rgba(255, 255, 255, 0.06);
		color: rgba(255, 255, 255, 0.5);
	}

	/* ============================================================
	   MENU
	   ============================================================ */
	.menu-list {}
	.menu-item {
		display: flex;
		align-items: center;
		padding: 16px 0;
		border-bottom: 1px solid rgba(255, 255, 255, 0.04);
	}
	.menu-item:last-child {
		border-bottom: none;
	}
	.menu-icon {
		width: 28px;
		font-size: 16px;
		margin-right: 12px;
		text-align: center;
		flex-shrink: 0;
	}
	.menu-body {
		flex: 1;
	}
	.menu-text {
		font-size: 14px;
		font-weight: 600;
		color: #fff;
	}
	.menu-text-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.menu-desc {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.3);
		margin-top: 2px;
		display: block;
	}
	.menu-arrow {
		color: rgba(255, 255, 255, 0.15);
		font-size: 20px;
		font-weight: 300;
	}
	.menu-logout .menu-text {
		color: #ef4444;
	}
	.leave-text {
		color: #f59e0b;
	}
	.msg-badge {
		background: #ef4444;
		color: #fff;
		font-size: 10px;
		font-weight: 700;
		padding: 1px 7px;
		border-radius: 8px;
		min-width: 18px;
		text-align: center;
	}

	/* ============================================================
	   MEMBER LIST
	   ============================================================ */
	.member-item {
		display: flex;
		align-items: center;
		padding: 14px 0;
		border-bottom: 1px solid rgba(255, 255, 255, 0.04);
		animation: txIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--i) * 0.04s + 0.1s);
	}
	.member-item:last-child {
		border-bottom: none;
	}
	.member-avatar {
		width: 42px;
		height: 42px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 16px;
		font-weight: 700;
		color: #fff;
		margin-right: 12px;
		flex-shrink: 0;
	}
	.member-info {
		flex: 1;
	}
	.member-name-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.member-name {
		font-size: 14px;
		font-weight: 600;
		color: #fff;
	}
	.btn-tiny {
		padding: 5px 12px;
		font-size: 11px;
		font-weight: 700;
		border-radius: 8px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s ease;
	}
	.btn-tiny:active {
		transform: scale(0.93);
	}
	.btn-tiny.danger {
		background: rgba(239, 68, 68, 0.12);
		color: #ef4444;
	}
	.btn-tiny.success {
		background: rgba(6, 214, 160, 0.12);
		color: #06d6a0;
	}

	/* ============================================================
	   REQUEST ITEM
	   ============================================================ */
	.request-item {
		display: flex;
		align-items: center;
		padding: 16px;
		background: rgba(255, 255, 255, 0.02);
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 14px;
		margin-bottom: 10px;
		animation: fadeSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--i) * 0.06s + 0.1s);
	}
	.request-icon {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 16px;
		margin-right: 12px;
		flex-shrink: 0;
	}
	.request-info {
		flex: 1;
	}
	.request-name {
		font-size: 14px;
		font-weight: 600;
		color: #fff;
	}
	.request-reason {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.35);
		margin-top: 2px;
	}
	.request-actions {
		display: flex;
		gap: 6px;
		flex-shrink: 0;
	}

	/* ============================================================
	   LOG ITEM
	   ============================================================ */
	.log-item {
		padding: 14px 0;
		border-bottom: 1px solid rgba(255, 255, 255, 0.04);
		font-size: 13px;
		animation: txIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--i) * 0.04s);
	}
	.log-top {
		margin-bottom: 4px;
	}
	.log-action {
		font-weight: 600;
		color: #fff;
	}
	.log-target {
		color: rgba(6, 214, 160, 0.8);
		margin-left: 6px;
	}
	.log-bottom {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.3);
		display: flex;
		gap: 6px;
	}
	.log-dot {
		opacity: 0.3;
	}

	/* ============================================================
	   MESSAGE ITEM
	   ============================================================ */
	.msg-item {
		padding: 16px;
		border-radius: 14px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		margin-bottom: 10px;
		display: flex;
		gap: 12px;
		animation: fadeSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--i) * 0.05s + 0.1s);
	}
	.msg-item.unread {
		background: rgba(6, 214, 160, 0.04);
		border-color: rgba(6, 214, 160, 0.1);
	}
	.msg-dot {
		width: 8px;
		height: 8px;
		background: #06d6a0;
		border-radius: 50%;
		margin-top: 6px;
		flex-shrink: 0;
	}
	.msg-body {
		flex: 1;
	}
	.msg-title {
		font-size: 14px;
		font-weight: 600;
		color: #fff;
	}
	.msg-preview {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.45);
		margin-top: 4px;
		line-height: 1.5;
	}
	.msg-time {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.2);
		margin-top: 6px;
		display: block;
	}

	/* ============================================================
	   EMPTY STATE
	   ============================================================ */
	.empty-state {
		text-align: center;
		padding: 48px 20px;
		color: rgba(255, 255, 255, 0.3);
	}
	.empty-icon {
		font-size: 40px;
		display: block;
		margin-bottom: 12px;
		opacity: 0.4;
	}
	.empty-simple {
		text-align: center;
		padding: 24px 0;
		color: rgba(255, 255, 255, 0.25);
		font-size: 13px;
	}

	/* ============================================================
	   FORM (used in settings & modal)
	   ============================================================ */
	.form-group {
		margin-bottom: 16px;
	}
	.form-label {
		display: block;
		font-size: 12px;
		font-weight: 600;
		color: rgba(255, 255, 255, 0.45);
		margin-bottom: 8px;
		letter-spacing: 0.5px;
		text-transform: uppercase;
	}
	.input-wrap {
		display: flex;
		align-items: center;
		background: rgba(255, 255, 255, 0.04);
		border: 1.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		padding: 0 14px;
		height: 48px;
		transition: all 0.3s ease;
	}
	.input-wrap:focus-within {
		border-color: rgba(6, 214, 160, 0.4);
		box-shadow: 0 0 0 4px rgba(6, 214, 160, 0.06);
	}
	.form-input {
		flex: 1;
		padding: 0;
		border: none;
		border-radius: 0;
		font-size: 15px;
		background: transparent;
		color: #fff;
		height: 48px;
		line-height: 48px;
		outline: none;
		display: flex;
		align-items: center;
	}
	.form-input[disabled] {
		color: rgba(255, 255, 255, 0.3);
	}
	.form-input::placeholder {
		color: rgba(255, 255, 255, 0.2);
	}
	.invite-row {
		display: flex;
		gap: 8px;
	}
	.invite-row .form-input {
		flex: 1;
	}

	/* ============================================================
	   BUTTONS
	   ============================================================ */
	.btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		padding: 0;
		border: none;
		border-radius: 12px;
		font-size: 15px;
		font-weight: 700;
		height: 50px;
		letter-spacing: 1px;
		transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
		position: relative;
		overflow: hidden;
	}
	.btn:active {
		transform: scale(0.97);
	}
	.btn-primary {
		background: linear-gradient(135deg, #06d6a0, #059669);
		color: #fff;
		box-shadow: 0 4px 24px rgba(6, 214, 160, 0.25);
	}
	.btn-danger {
		background: linear-gradient(135deg, #ef4444, #dc2626);
		color: #fff;
		box-shadow: 0 4px 24px rgba(239, 68, 68, 0.25);
	}
	.btn-ghost {
		background: rgba(255, 255, 255, 0.04);
		color: rgba(255, 255, 255, 0.6);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}
	.btn-sm {
		padding: 0 18px;
		font-size: 13px;
		font-weight: 600;
		height: 40px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: 10px;
		background: rgba(6, 214, 160, 0.1);
		color: #06d6a0;
		border: none;
		white-space: nowrap;
		transition: all 0.2s ease;
	}
	.btn-sm:active {
		transform: scale(0.95);
	}
	.btn-sm.outline {
		background: transparent;
		border: 1.5px solid rgba(255, 255, 255, 0.1);
		color: rgba(255, 255, 255, 0.6);
	}

	/* ============================================================
	   ROLE INFO
	   ============================================================ */
	.role-section {
		margin-bottom: 12px;
	}
	.role-title {
		font-size: 15px;
		font-weight: 700;
		color: #fff;
	}
	.role-list {
		padding-left: 4px;
	}
	.role-perm {
		display: block;
		font-size: 13px;
		line-height: 2.2;
		color: rgba(255, 255, 255, 0.6);
		padding-left: 12px;
		position: relative;
	}
	.role-perm::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		transform: translateY(-50%);
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.2);
	}

	/* ============================================================
	   CONFIRM TEXT
	   ============================================================ */
	.confirm-text {
		text-align: center;
		font-size: 14px;
		color: rgba(255, 255, 255, 0.5);
		line-height: 1.6;
	}
</style>
