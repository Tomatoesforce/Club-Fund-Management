<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<button class="uni-button" type="warn" size="mini" :disabled="!selectedIndexs.length" @click="delTable">批量移除</button>
				<download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData"
					:type="exportExcel.type" :name="exportExcel.filename">
					<button class="uni-button" type="primary" size="mini">导出Excel</button>
				</download-excel>
			</view>
		</view>
		<view style="padding: 12px 15px; background: #fff; border-bottom: 1px solid #ebeef5; font-size: 16px; font-weight: 600; color: #333;">成员管理</view>
		<view class="uni-container">
			<unicloud-db ref="udb" collection="club-members" :where="where" page-data="replace"
				:orderby="orderby" :getcount="true" :page-size="options.pageSize"
				:page-current="options.pageCurrent" v-slot:default="{ data, pagination, loading, error, options: dbOptions }"
				loadtime="manual" @load="onqueryload">
				<uni-table ref="table" :loading="loading" border stripe type="selection" @selection-change="selectionChange">
					<uni-tr>
						<uni-th align="center">显示名</uni-th>
						<uni-th align="center">所属社团</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.role_localdata"
							@filter-change="filterChange($event, 'role')">角色</uni-th>
						<uni-th align="center">昵称</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata"
							@filter-change="filterChange($event, 'status')">状态</uni-th>
						<uni-th align="center">加入时间</uni-th>
						<uni-th align="center">操作</uni-th>
					</uni-tr>
					<uni-tr v-for="(item,index) in data" :key="index">
						<uni-td align="center">{{getDisplayName(item)}}</uni-td>
						<uni-td align="center">{{getClubName(item)}}</uni-td>
						<uni-td align="center">{{item.role}}</uni-td>
						<uni-td align="center">{{item.nickname || '-'}}</uni-td>
						<uni-td align="center">{{item.statusText}}</uni-td>
						<uni-td align="center"><uni-dateformat :threshold="[0, 0]" :date="item.joinedAt"></uni-dateformat></uni-td>
						<uni-td align="center">
							<button @click="confirmDelete(item._id)" class="uni-button" size="mini" type="warn">移除</button>
						</uni-td>
					</uni-tr>
				</uni-table>
				<view class="uni-pagination-box">
					<uni-pagination show-icon show-page-size :page-size="pagination.size" v-model="pagination.current"
						:total="pagination.count" @change="onPageChanged" @pageSizeChange="changeSize" />
				</view>
			</unicloud-db>
		</view>
	</view>
</template>

<script>
const db = uniCloud.database()
const dbCmd = db.command
const dbOrderBy = 'joinedAt desc'
const pageSize = 20
const pageCurrent = 1

export default {
	data() {
		return {
			query: '',
			where: '',
			orderby: dbOrderBy,
			selectedIndexs: [],
			options: {
				pageSize, pageCurrent,
				filterData: {
					role_localdata: [
						{ text: "社长", value: "社长" },
						{ text: "普通社员", value: "普通社员" }
					],
					status_localdata: [
						{ text: "正常", value: 0, checked: true },
						{ text: "已退出", value: 1 }
					]
				}
			},
			exportExcel: {
				filename: "club-members.xls", type: "xls",
				fields: { "显示名": "userDisplayName", "所属社团": "clubName", "角色": "role", "状态": "status", "加入时间": "joinedAt" }
			},
			exportExcelData: [],
			nameMap: {},
			displayNameMap: {}
		}
	},
	onReady() { this.$refs.udb.loadData() },
	methods: {
		onqueryload(data) {
			const statusTexts = { 0: '正常', 1: '已退出' }
			for (const item of data) {
				item.joinedAt = this.$formatDate(item.joinedAt)
				item.statusText = statusTexts[item.status] || item.status
			}
			this.exportExcelData = data
			this.loadEnrichment(data)
		},
		async loadEnrichment(data) {
			try {
				const clubCo = uniCloud.importObject('club-co')
				const clubIds = [...new Set(data.map(i => i.clubId).filter(Boolean))]
				const userIds = [...new Set(data.map(i => i.userId).filter(Boolean))]
				const [clubMap, studentMap] = await Promise.all([
					clubIds.length ? clubCo.lookupClubs(clubIds) : {},
					userIds.length ? clubCo.lookupStudents(userIds) : {}
				])
				this.nameMap = clubMap
				this.displayNameMap = studentMap
			} catch (e) { console.error('loadEnrichment', e) }
		},
		getClubName(item) {
			return this.nameMap[item.clubId] || item.clubId
		},
		getDisplayName(item) {
			return this.displayNameMap[item.userId] || item.userId || '-'
		},
		loadData(clear = true) { this.$refs.udb.loadData({ clear }) },
		onPageChanged(e) {
			this.selectedIndexs.length = 0
			this.$refs.table.clearSelection()
			this.$refs.udb.loadData({ current: e.current })
		},
		changeSize(pageSize) {
			this.options.pageSize = pageSize
			this.options.pageCurrent = 1
			this.$nextTick(() => this.loadData())
		},
		selectedItems() { return this.selectedIndexs.map(i => this.$refs.udb.dataList[i]._id) },
		delTable() { this.$refs.udb.remove(this.selectedItems(), { success: () => { this.$refs.table.clearSelection() } }) },
		selectionChange(e) { this.selectedIndexs = e.detail.index },
		confirmDelete(id) { this.$refs.udb.remove(id, { success: () => { this.$refs.table.clearSelection() } }) },
		filterChange(e, name) {
			this.where = e.filter && e.filter.length ? { [name]: e.filter[0] } : ''
			this.$nextTick(() => this.$refs.udb.loadData())
		}
	}
}
</script>
